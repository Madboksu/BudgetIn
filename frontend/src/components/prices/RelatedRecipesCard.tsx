"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ArrowRightIcon, ClockIcon } from "@/components/ui";
import { formatDuration, formatRupiah } from "@/lib/format";
import { buildRecipeDetailPath, buildRecipesPath } from "@/lib/routes";
import type { RecommendedRecipe } from "@/lib/schemas";

interface RelatedRecipesCardProps {
  readonly ingredientLabel: string;
  readonly regionId?: string;
  readonly recipes: readonly RecommendedRecipe[];
  readonly isLoading: boolean;
}

export function RelatedRecipesCard({
  ingredientLabel,
  regionId,
  recipes,
  isLoading,
}: RelatedRecipesCardProps) {
  const { locale, t } = useLocale();
  const allRecipesHref = buildRecipesPath({
    search: ingredientLabel.split(/\s+/)[0],
    regionId,
  });

  return (
    <aside className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
      <h2 className="text-base font-extrabold tracking-tight text-ink-primary">
        {t("prices.relatedTitle", { ingredient: ingredientLabel })}
      </h2>
      <p className="mt-1 text-xs text-ink-muted">
        {t("prices.relatedSubtitle")}
      </p>

      {isLoading ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-xl bg-surface-muted"
            />
          ))}
        </div>
      ) : recipes.length > 0 ? (
        <ul className="mt-4 divide-y divide-border-subtle/80">
          {recipes.map((recipe) => (
            <li
              key={recipe.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-primary">
                  {recipe.name}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                  <span className="font-semibold tabular-nums text-ink-secondary">
                    {formatRupiah(recipe.estimated_cost)}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {formatDuration(recipe.cook_time_minutes, locale)}
                  </span>
                </p>
              </div>

              <Link
                href={buildRecipeDetailPath(recipe.id, { regionId })}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                <span>{t("prices.relatedView")}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-surface-muted/70 px-4 py-4 text-xs leading-relaxed text-ink-muted">
          {t("prices.relatedEmpty", { ingredient: ingredientLabel })}
        </p>
      )}

      <div className="mt-5">
        <Link
          href={allRecipesHref}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <span>{t("prices.relatedViewAll", { ingredient: ingredientLabel })}</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
    </aside>
  );
}
