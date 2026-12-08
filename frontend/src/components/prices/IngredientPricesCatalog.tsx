"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth";
import { Container } from "@/components/ui";
import { ApiError } from "@/lib/api/auth";
import {
  fetchLatestPrices,
  fetchRegions,
  isLiveScrapedPrice,
  triggerPriceSync,
} from "@/lib/api/prices";
import type {
  ApiRegion,
  LatestPriceItem,
  LatestPricesResponse,
} from "@/lib/schemas";
import { loadPreferredRegion } from "@/lib/storage";
import {
  ITEMS_PER_PAGE,
  PRICE_SORT_OPTIONS,
  type PriceSortId,
} from "@/types/prices";
import { IngredientPricesTable } from "./IngredientPricesTable";
import { PricesFilterBar } from "./PricesFilterBar";
import { PricesPageHeader } from "./PricesPageHeader";
import { PricesPagination } from "./PricesPagination";

function pickDefaultRegionId(regions: readonly ApiRegion[]): string {
  if (regions.length === 0) return "";

  const saved = loadPreferredRegion()?.toLowerCase().trim();
  if (saved) {
    const matchedSaved = regions.find((r) =>
      r.name.toLowerCase().includes(saved),
    );
    if (matchedSaved) return matchedSaved.id;
  }

  const surabaya = regions.find((r) =>
    r.name.toLowerCase().includes("surabaya"),
  );
  if (surabaya) return surabaya.id;

  const firstCity = regions.find((r) => r.region_level === "kabupaten_kota");
  return (firstCity ?? regions[0]).id;
}

function sortPriceItems(
  items: readonly LatestPriceItem[],
  sortBy: PriceSortId,
): LatestPriceItem[] {
  const copy = [...items];

  switch (sortBy) {
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "category-asc":
      return copy.sort((a, b) => {
        const catA = a.category || "Umum";
        const catB = b.category || "Umum";
        if (catA !== catB) return catA.localeCompare(catB, "id");
        return a.ingredient_name.localeCompare(b.ingredient_name, "id");
      });
    case "name-asc":
    default:
      return copy.sort((a, b) =>
        a.ingredient_name.localeCompare(b.ingredient_name, "id"),
      );
  }
}

export function IngredientPricesCatalog() {
  const { user } = useAuth();

  const [regions, setRegions] = useState<ApiRegion[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>("");
  const [pricesResponse, setPricesResponse] =
    useState<LatestPricesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedSort, setSelectedSort] = useState<PriceSortId>("name-asc");
  const [currentPage, setCurrentPage] = useState(1);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Fetch regions dan snapshot harga terbaru secara paralel (tanpa waterfall!)
  // Pergantian kota di dropdown langsung difilter di memori secara instan (< 1 ms)
  useEffect(() => {
    let isCancelled = false;

    Promise.all([fetchRegions(), fetchLatestPrices()])
      .then(([regionList, priceSnapshot]) => {
        if (isCancelled) return;
        setRegions(regionList);
        setSelectedRegionId((prev) => prev || pickDefaultRegionId(regionList));
        setPricesResponse(priceSnapshot);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setPricesResponse(null);
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Gagal memuat data harga bahan pangan dari backend.",
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [reloadNonce]);

  // Filter ke data scraping PIHPS up-to-date + wilayah yang dipilih secara instan
  const regionItems = useMemo(() => {
    const liveItems = (pricesResponse?.data ?? []).filter(isLiveScrapedPrice);
    if (!selectedRegionId || selectedRegionId === "all") {
      return liveItems;
    }
    return liveItems.filter((item) => item.region_id === selectedRegionId);
  }, [pricesResponse, selectedRegionId]);

  const dynamicCategories = useMemo(() => {
    const unique = new Set<string>();
    for (const item of regionItems) {
      unique.add(item.category || "Umum");
    }
    return [
      "Semua",
      ...Array.from(unique).sort((a, b) => a.localeCompare(b, "id")),
    ];
  }, [regionItems]);

  const effectiveCategory = dynamicCategories.includes(selectedCategory)
    ? selectedCategory
    : "Semua";

  const filteredAndSortedItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = regionItems.filter((item) => {
      const itemCategory = item.category || "Umum";
      const matchesCategory =
        effectiveCategory === "Semua" || itemCategory === effectiveCategory;
      const matchesSearch =
        !normalizedQuery ||
        item.ingredient_name.toLowerCase().includes(normalizedQuery) ||
        itemCategory.toLowerCase().includes(normalizedQuery) ||
        item.region_name.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });

    return sortPriceItems(filtered, selectedSort);
  }, [regionItems, effectiveCategory, searchQuery, selectedSort]);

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

  const latestObservedDate = useMemo(() => {
    let newest = "";
    for (const item of regionItems) {
      if (item.observed_date && item.observed_date > newest) {
        newest = item.observed_date;
      }
    }
    return newest || pricesResponse?.tanggal_update || null;
  }, [regionItems, pricesResponse]);

  const handleRetry = useCallback(() => {
    setErrorMessage(null);
    setIsLoading(true);
    setReloadNonce((prev) => prev + 1);
  }, []);

  async function handleAdminSync() {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const result = await triggerPriceSync("Jawa Timur");
      setSyncMessage(
        `${result.message}: ${result.summary.ingredients_upserted} bahan & ${result.summary.prices_upserted} harga (${result.summary.observation_date}).`,
      );
      setIsLoading(true);
      setReloadNonce((prev) => prev + 1);
    } catch (error) {
      setSyncMessage(
        error instanceof ApiError
          ? error.message
          : "Gagal menyinkronkan data harga dari price engine.",
      );
    } finally {
      setIsSyncing(false);
    }
  }

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedCategory("Semua");
    setSelectedSort("name-asc");
    setCurrentPage(1);
  }

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        <PricesPageHeader
          regions={regions}
          selectedRegionId={selectedRegionId}
          onRegionChange={(nextId) => {
            setSelectedRegionId(nextId);
            setCurrentPage(1);
          }}
          isLoadingRegions={isLoading && regions.length === 0}
          latestUpdateDate={latestObservedDate}
          canSync={user?.role === "admin"}
          isSyncing={isSyncing}
          onTriggerSync={() => void handleAdminSync()}
        />

        {syncMessage ? (
          <p
            role="status"
            className="mt-4 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-xs font-medium text-brand-primary"
          >
            {syncMessage}
          </p>
        ) : null}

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
          categories={dynamicCategories}
          selectedCategory={effectiveCategory}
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
            showRegionColumn={selectedRegionId === "all"}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onResetFilters={handleResetFilters}
            onRetry={handleRetry}
          />

          {!isLoading && !errorMessage ? (
            <PricesPagination
              currentPage={safePage}
              totalPages={totalPages}
              startIndex={startIndex}
              endIndex={endIndex}
              totalItems={totalItems}
              onPageChange={setCurrentPage}
            />
          ) : null}
        </section>

        {pricesResponse ? (
          <aside className="mt-4 rounded-xl border border-border-subtle/80 bg-surface-muted/60 px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
            <p>
              <strong className="font-semibold text-ink-secondary">
                Sumber Data:
              </strong>{" "}
              PIHPS Bank Indonesia. {pricesResponse.disclaimer}
            </p>
          </aside>
        ) : null}
      </Container>
    </main>
  );
}
