"use client";

import { useState } from "react";
import { useLocale } from "@/components/preferences";
import { ChevronDownIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { TranslationKey } from "@/lib/i18n";
import {
  COOKING_STYLE_OPTIONS,
  FLAVOR_PROFILE_OPTIONS,
  MAIN_INGREDIENT_OPTIONS,
  type FilterCheckboxOption,
  type RecipeSidebarFilters,
} from "@/types/recipes";

interface RecipeFilterSidebarProps {
  readonly filters: RecipeSidebarFilters;
  readonly onToggleCookingStyle: (id: string) => void;
  readonly onToggleFlavor: (id: string) => void;
  readonly onToggleMainIngredient: (id: string) => void;
  readonly onReset: () => void;
}

const OPTION_LABEL_KEYS: Record<string, TranslationKey> = {
  kuah: "recipes.optKuah",
  tumis: "recipes.optTumis",
  goreng: "recipes.optGoreng",
  "kukus-rebus": "recipes.optKukusRebus",
  pedas: "recipes.optPedas",
  gurih: "recipes.optGurih",
  asin: "recipes.optAsin",
  manis: "recipes.optManis",
  ayam: "recipes.optAyam",
  daging: "recipes.optDaging",
  telur: "recipes.optTelur",
  "tahu-tempe": "recipes.optTahuTempe",
  "ikan-udang": "recipes.optIkanUdang",
};

interface FilterGroupProps {
  readonly title: string;
  readonly options: readonly FilterCheckboxOption[];
  readonly selectedIds: readonly string[];
  readonly onToggle: (id: string) => void;
  readonly translateOption: (opt: FilterCheckboxOption) => string;
}

function FilterGroup({
  title,
  options,
  selectedIds,
  onToggle,
  translateOption,
}: FilterGroupProps) {
  return (
    <div>
      <h3 className="text-xs font-bold tracking-tight text-ink-primary">
        {title}
      </h3>
      <ul className="mt-2.5 space-y-2">
        {options.map((option) => {
          const checked = selectedIds.includes(option.id);
          return (
            <li key={option.id}>
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-ink-secondary transition-colors hover:text-ink-primary">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(option.id)}
                  className="h-4 w-4 cursor-pointer rounded border-border-subtle accent-brand-primary"
                />
                <span className={checked ? "font-semibold text-ink-primary" : ""}>
                  {translateOption(option)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RecipeFilterSidebar({
  filters,
  onToggleCookingStyle,
  onToggleFlavor,
  onToggleMainIngredient,
  onReset,
}: RecipeFilterSidebarProps) {
  const { t } = useLocale();
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  const activeCount =
    filters.cookingStyles.length +
    filters.flavors.length +
    filters.mainIngredients.length;

  const translateOption = (opt: FilterCheckboxOption): string => {
    const key = OPTION_LABEL_KEYS[opt.id];
    return key ? t(key) : opt.label;
  };

  return (
    <aside className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsMobileExpanded((prev) => !prev)}
          aria-expanded={isMobileExpanded}
          className="flex flex-1 cursor-pointer items-center justify-between text-left lg:cursor-default"
        >
          <span className="text-sm font-extrabold tracking-tight text-ink-primary">
            {t("recipes.sidebarTitle")}
            {activeCount > 0 ? (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-soft px-1.5 text-[11px] font-bold text-brand-primary">
                {activeCount}
              </span>
            ) : null}
          </span>
          <ChevronDownIcon
            className={cn(
              "h-4 w-4 text-ink-muted transition-transform lg:hidden",
              isMobileExpanded && "rotate-180",
            )}
          />
        </button>

        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          {t("common.reset")}
        </button>
      </div>

      <div
        className={cn(
          "mt-5 space-y-5 border-t border-border-subtle/80 pt-4",
          isMobileExpanded ? "block" : "hidden lg:block",
        )}
      >
        <FilterGroup
          title={t("recipes.sidebarCookingStyle")}
          options={COOKING_STYLE_OPTIONS}
          selectedIds={filters.cookingStyles}
          onToggle={onToggleCookingStyle}
          translateOption={translateOption}
        />

        <FilterGroup
          title={t("recipes.sidebarFlavor")}
          options={FLAVOR_PROFILE_OPTIONS}
          selectedIds={filters.flavors}
          onToggle={onToggleFlavor}
          translateOption={translateOption}
        />

        <FilterGroup
          title={t("recipes.sidebarMainIngredient")}
          options={MAIN_INGREDIENT_OPTIONS}
          selectedIds={filters.mainIngredients}
          onToggle={onToggleMainIngredient}
          translateOption={translateOption}
        />
      </div>
    </aside>
  );
}
