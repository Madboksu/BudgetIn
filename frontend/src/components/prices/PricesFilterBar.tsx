"use client";

import {
  ChevronDownIcon,
  CloseIcon,
  SearchIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type {
  IngredientCategoryId,
  IngredientCategoryOption,
  PriceSortId,
  PriceSortOption,
} from "@/types/prices";

interface PricesFilterBarProps {
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly sortOptions: readonly PriceSortOption[];
  readonly selectedSort: PriceSortId;
  readonly onSortChange: (value: PriceSortId) => void;
  readonly categories: readonly IngredientCategoryOption[];
  readonly selectedCategory: IngredientCategoryId;
  readonly onCategoryChange: (value: IngredientCategoryId) => void;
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
  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative w-full sm:max-w-[340px]">
          <label htmlFor="ingredient-table-search" className="sr-only">
            Cari nama bahan pangan
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            id="ingredient-table-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari nama bahan pangan..."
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
              aria-label="Hapus pencarian bahan pangan"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Sort Dropdown */}
        <div className="relative w-full sm:w-auto">
          <label htmlFor="ingredient-sort-select" className="sr-only">
            Urutkan daftar harga bahan pangan
          </label>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted"
          >
            Sort by:
          </span>
          <select
            id="ingredient-sort-select"
            value={selectedSort}
            onChange={(event) =>
              onSortChange(event.target.value as PriceSortId)
            }
            className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-[60px] pr-9 text-xs font-semibold text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.02)] transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 sm:w-auto sm:min-w-[196px]"
          >
            {sortOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      {/* Category Pills */}
      <div
        role="tablist"
        aria-label="Filter kategori bahan pangan"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {categories.map((category) => {
          const isActive = category.id === selectedCategory;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(category.id)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                isActive
                  ? "border-brand-primary bg-brand-primary font-semibold text-white shadow-[0_1px_3px_rgba(244,123,32,0.28)]"
                  : "border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft/40 hover:text-ink-primary",
              )}
            >
              {category.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
