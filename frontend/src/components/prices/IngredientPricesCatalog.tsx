"use client";

import { useMemo, useState } from "react";
import { Container } from "@/components/ui";
import {
  INGREDIENT_CATALOG_MOCK,
  INGREDIENT_CATEGORIES,
  ITEMS_PER_PAGE,
  PRICE_REGIONS,
  PRICE_SORT_OPTIONS,
} from "@/data/prices.mock";
import type {
  IngredientCatalogItem,
  IngredientCategoryId,
  PriceSortId,
} from "@/types/prices";
import { IngredientPricesTable } from "./IngredientPricesTable";
import { PriceBreadcrumb } from "./PriceBreadcrumb";
import { PriceHistoryModal } from "./PriceHistoryModal";
import { PricesFilterBar } from "./PricesFilterBar";
import { PricesPageHeader } from "./PricesPageHeader";
import { PricesPagination } from "./PricesPagination";

function applyRegionMultiplier(
  item: IngredientCatalogItem,
  multiplier: number,
): IngredientCatalogItem {
  if (multiplier === 1) return item;

  const roundToHundred = (amount: number) =>
    Math.max(500, Math.round((amount * multiplier) / 100) * 100);

  return {
    ...item,
    price: roundToHundred(item.price),
    history: item.history.map((point) => ({
      ...point,
      price: roundToHundred(point.price),
    })),
  };
}

function sortItems(
  items: readonly IngredientCatalogItem[],
  sortBy: PriceSortId,
): IngredientCatalogItem[] {
  const copy = [...items];

  switch (sortBy) {
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "name-asc":
      return copy.sort((a, b) => a.name.localeCompare(b.name, "id"));
    case "change-desc":
      return copy.sort((a, b) => b.deltaAmount - a.deltaAmount);
    case "popular":
    default:
      return copy.sort((a, b) => a.popularityRank - b.popularityRank);
  }
}

export function IngredientPricesCatalog() {
  const [selectedRegion, setSelectedRegion] = useState("surabaya");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<IngredientCategoryId>("all");
  const [selectedSort, setSelectedSort] = useState<PriceSortId>("popular");
  const [currentPage, setCurrentPage] = useState(1);
  const [historyItem, setHistoryItem] = useState<IngredientCatalogItem | null>(
    null,
  );

  const activeRegion =
    PRICE_REGIONS.find((region) => region.value === selectedRegion) ??
    PRICE_REGIONS[0];

  const filteredAndSortedItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = INGREDIENT_CATALOG_MOCK.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categoryId === selectedCategory;
      const matchesSearch =
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    }).map((item) => applyRegionMultiplier(item, activeRegion.multiplier));

    return sortItems(filtered, selectedSort);
  }, [searchQuery, selectedCategory, selectedSort, activeRegion.multiplier]);

  const totalItems = filteredAndSortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startOffset = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredAndSortedItems.slice(
    startOffset,
    startOffset + ITEMS_PER_PAGE,
  );

  const startIndex = totalItems === 0 ? 0 : startOffset + 1;
  const endIndex = Math.min(startOffset + ITEMS_PER_PAGE, totalItems);

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedSort("popular");
    setCurrentPage(1);
  }

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        <PriceBreadcrumb />

        <PricesPageHeader
          regions={PRICE_REGIONS}
          selectedRegion={selectedRegion}
          onRegionChange={(region) => {
            setSelectedRegion(region);
            setHistoryItem(null);
          }}
        />

        <PricesFilterBar
          searchQuery={searchQuery}
          onSearchChange={(query) => {
            setSearchQuery(query);
            setCurrentPage(1);
          }}
          sortOptions={PRICE_SORT_OPTIONS}
          selectedSort={selectedSort}
          onSortChange={(sort) => {
            setSelectedSort(sort);
            setCurrentPage(1);
          }}
          categories={INGREDIENT_CATEGORIES}
          selectedCategory={selectedCategory}
          onCategoryChange={(category) => {
            setSelectedCategory(category);
            setCurrentPage(1);
          }}
        />

        <section
          aria-label="Tabel daftar harga bahan pangan"
          className="mt-5 overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-[0_1px_4px_rgba(28,25,23,0.04)]"
        >
          <IngredientPricesTable
            items={paginatedItems}
            onSelectHistory={setHistoryItem}
            onResetFilters={handleResetFilters}
          />

          <PricesPagination
            currentPage={safePage}
            totalPages={totalPages}
            startIndex={startIndex}
            endIndex={endIndex}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
          />
        </section>
      </Container>

      <PriceHistoryModal
        item={historyItem}
        regionLabel={activeRegion.label}
        onClose={() => setHistoryItem(null)}
      />
    </main>
  );
}
