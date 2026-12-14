"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/components/preferences";
import { Button, Container } from "@/components/ui";
import type {
  RecipeFilterId,
  RecipeFilterTab,
  RecipeInspirationItem,
} from "@/types/landing";
import { RecipeCard } from "./RecipeCard";
import { RecipeFilterTabs } from "./RecipeFilterTabs";

interface RecipeInspirationSectionProps {
  readonly tabs: readonly RecipeFilterTab[];
  readonly recipes: readonly RecipeInspirationItem[];
  readonly isLoading?: boolean;
  readonly errorMessage?: string | null;
  readonly onRetry?: () => void;
}

const SKELETON_ITEMS = [1, 2, 3, 4];

function matchesFilter(
  recipe: RecipeInspirationItem,
  filterId: RecipeFilterId,
): boolean {
  switch (filterId) {
    case "under-25k":
      return recipe.estimatedCost < 25000;
    case "25k-50k":
      return recipe.estimatedCost >= 25000 && recipe.estimatedCost <= 50000;
    case "quick":
      return recipe.durationMinutes <= 20;
    case "all":
    default:
      return true;
  }
}

export function RecipeInspirationSection({
  tabs,
  recipes,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: RecipeInspirationSectionProps) {
  const { t } = useLocale();
  const [activeFilter, setActiveFilter] = useState<RecipeFilterId>("all");

  const localizedTabs = useMemo<readonly RecipeFilterTab[]>(
    () =>
      tabs.map((tab) => {
        switch (tab.id) {
          case "all":
            return { ...tab, label: t("landing.filterAll") };
          case "under-25k":
            return { ...tab, label: t("landing.filterUnder25k") };
          case "25k-50k":
            return { ...tab, label: t("landing.filter25kTo50k") };
          case "quick":
            return { ...tab, label: t("landing.filterQuick") };
          default:
            return tab;
        }
      }),
    [tabs, t],
  );

  const filteredRecipes = useMemo(
    () =>
      recipes
        .filter((recipe) => matchesFilter(recipe, activeFilter))
        .slice(0, 8),
    [recipes, activeFilter],
  );

  return (
    <section
      id="resep"
      aria-labelledby="recipe-inspiration-heading"
      className="pt-6 pb-12 sm:pt-8 sm:pb-16"
    >
      <Container>
        <h2
          id="recipe-inspiration-heading"
          className="text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl"
        >
          {t("landing.inspirationHeading")}
        </h2>

        <RecipeFilterTabs
          tabs={localizedTabs}
          activeTab={activeFilter}
          onChange={setActiveFilter}
        />

        {isLoading ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SKELETON_ITEMS.map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-border-subtle bg-surface"
              >
                <div className="aspect-[16/11] w-full animate-pulse bg-surface-muted" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
                  <div className="h-9 w-full animate-pulse rounded-lg bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface px-4 py-8 text-center">
            <p className="text-sm font-semibold text-ink-primary">
              {errorMessage}
            </p>
            {onRetry ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="mt-3 border-border-subtle"
              >
                {t("common.retry")}
              </Button>
            ) : null}
          </div>
        ) : filteredRecipes.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl border border-border-subtle bg-surface px-4 py-8 text-center text-sm text-ink-muted">
            {t("landing.inspirationEmpty")}
          </p>
        )}
      </Container>
    </section>
  );
}
