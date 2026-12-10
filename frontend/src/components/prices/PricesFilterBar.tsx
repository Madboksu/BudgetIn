"use client";

import { useLocale } from "@/components/preferences";
import { ChevronDownIcon, CloseIcon, SearchIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { PriceSortId, PriceSortOption } from "@/types/prices";

interface PricesFilterBarProps {
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly sortOptions: readonly PriceSortOption[];
  readonly selectedSort: PriceSortId;
  readonly onSortChange: (value: PriceSortId) => void;
  readonly categories: readonly string[];
  readonly selectedCategory: string;
  readonly onCategoryChange: (value: string) => void;
}

export function PricesFilterBar({
  searchQuery,
  onSearchChange,
  sortOptions,
  selectedSort,
  onSortChange,
  categories,
  selectedCategory,
  onCategoryChange,
}: PricesFilterBarProps) {
  const { t } = useLocale();

  function translateSortLabel(option: PriceSortOption): string {
    switch (option.id) {
      case "name-asc":
        return t("prices.sortNameAsc");
      case "price-asc":
        return t("prices.sortPriceAsc");
      case "price-desc":
        return t("prices.sortPriceDesc");
      case "category-asc":
        return t("prices.sortCategoryAsc");
      default:
        return option.label;
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative w-full sm:max-w-[340px]">
          <label htmlFor="ingredient-table-search" className="sr-only">
            {t("prices.searchAria")}
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            id="ingredient-table-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("prices.searchPlaceholder")}
            className={cn(
              "h-10 w-full rounded-xl border border-border-subtle bg-surface pl-10 pr-4 text-sm text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.02)]",
              "placeholder:text-ink-muted/85 transition-colors",
              "focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15",
              searchQuery ? "pr-9" : "",
            )}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t("prices.clearSearchAria")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Sort Dropdown */}
        <div className="relative w-full sm:w-auto">
          <label htmlFor="ingredient-sort-select" className="sr-only">
            {t("prices.sortAria")}
          </label>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted"
          >
            {t("prices.sortByLabel")}
          </span>
          <select
            id="ingredient-sort-select"
            value={selectedSort}
            onChange={(event) =>
              onSortChange(event.target.value as PriceSortId)
            }
            className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-[66px] pr-9 text-xs font-semibold text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.02)] transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 sm:w-auto sm:min-w-[206px]"
          >
            {sortOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {translateSortLabel(option)}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      {/* Dynamic Category Pills */}
      <div
        role="tablist"
        aria-label={t("prices.categoryTablistAria")}
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {categories.map((category) => {
          const isActive = category === selectedCategory;
          const displayCategory =
            category === "Semua" ? t("common.all") : category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(category)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                isActive
                  ? "border-brand-primary bg-brand-primary font-semibold text-white shadow-[0_1px_3px_rgba(244,123,32,0.28)]"
                  : "border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft/40 hover:text-ink-primary",
              )}
            >
              {displayCategory}
            </button>
          );
        })}
      </div>
    </div>
  );
}
