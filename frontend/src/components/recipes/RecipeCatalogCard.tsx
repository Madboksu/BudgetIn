"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { BookmarkIcon, ClockIcon, UsersIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration, formatRupiah, formatServings } from "@/lib/format";
import { resolveRecipeThumbnail } from "@/lib/recipe-filters";
import { buildRecipeDetailPath } from "@/lib/routes";
import type { RecommendedRecipe } from "@/lib/schemas";

interface RecipeCatalogCardProps {
  readonly recipe: RecommendedRecipe;
  readonly activeBudget: number;
  readonly regionId?: string;
  readonly isSaved?: boolean;
  readonly isTogglingSave?: boolean;
  readonly onToggleSave?: (recipeId: string) => void;
}

export function RecipeCatalogCard({
  recipe,
  activeBudget,
  regionId,
  isSaved = false,
  isTogglingSave = false,
  onToggleSave,
}: RecipeCatalogCardProps) {
  const { locale, t } = useLocale();
  const thumbnailSrc = resolveRecipeThumbnail(recipe);
  const detailHref = buildRecipeDetailPath(recipe.id, {
    servings: recipe.target_servings,
    regionId: regionId || undefined,
  });
  const savings =
    activeBudget > 0 && recipe.savings > 0
      ? recipe.savings
      : activeBudget > recipe.estimated_cost
        ? activeBudget - recipe.estimated_cost
        : 0;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-[0_1px_4px_rgba(28,25,23,0.04)] transition-shadow duration-150 hover:shadow-md">
      <div>
        <div className="flex items-start gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
            <Image
              src={thumbnailSrc}
              alt={recipe.name}
              width={48}
              height={48}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3 w-3" />
                {formatDuration(recipe.cook_time_minutes, locale)}
              </span>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1">
                <UsersIcon className="h-3 w-3" />
                {formatServings(recipe.target_servings, locale)}
              </span>
            </p>
            <h2 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-snug tracking-tight text-ink-primary">
              <Link
                href={detailHref}
                className="transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                {recipe.name}
              </Link>
            </h2>
          </div>

          {onToggleSave ? (
            <button
              type="button"
              disabled={isTogglingSave}
              onClick={() => onToggleSave(recipe.id)}
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? t("recipes.unsaveRecipeAria", { name: recipe.name })
                  : t("recipes.saveRecipeAria", { name: recipe.name })
              }
              title={
                isSaved
                  ? t("recipes.savedRecipeTitle")
                  : t("recipes.saveRecipeTitle")
              }
              className={cn(
                "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-wait disabled:opacity-50",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                isSaved
                  ? "border-brand-border bg-brand-soft text-brand-primary hover:bg-brand-primary hover:text-white"
                  : "border-border-subtle bg-surface text-ink-muted hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary",
              )}
            >
              <BookmarkIcon filled={isSaved} className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
          {recipe.description ||
            t("recipes.cardDefaultDesc", {
              matched: recipe.matched_ingredients,
              total: recipe.total_ingredients,
            })}
        </p>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2 border-t border-border-subtle/70 pt-3">
        <div>
          <p className="text-xs text-ink-secondary">
            {t("recipes.cardEstimated")}{" "}
            <strong className="font-extrabold tabular-nums text-ink-primary">
              {formatRupiah(recipe.estimated_cost)}
            </strong>
          </p>

          {savings > 0 ? (
            <span className="mt-1 inline-flex items-center rounded-full bg-status-down-bg px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-status-down-ink">
              {t("recipes.cardSavings", { amount: formatRupiah(savings) })}
            </span>
          ) : (
            <span className="mt-1 inline-flex items-center text-[11px] text-ink-muted">
              {t("recipes.cardMatchedCount", {
                matched: recipe.matched_ingredients,
                total: recipe.total_ingredients,
              })}
            </span>
          )}
        </div>

        <Link
          href={detailHref}
          className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          {t("common.details")}
        </Link>
      </div>
    </article>
  );
}
