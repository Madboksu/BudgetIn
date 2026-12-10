"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ClockIcon, UsersIcon } from "@/components/ui";
import { formatDuration, formatRupiah, formatServings } from "@/lib/format";
import type { RecipeInspirationItem } from "@/types/landing";

interface RecipeCardProps {
  readonly recipe: RecipeInspirationItem;
}

export function RecipeCard({ recipe }: RecipeCardProps) {
  const { locale, t } = useLocale();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-[0_1px_3px_rgba(28,25,23,0.04)] transition-shadow duration-150 hover:shadow-md">
      <div className="relative aspect-[16/11] w-full overflow-hidden bg-surface-muted">
        <Image
          src={recipe.imageSrc}
          alt={recipe.imageAlt}
          width={400}
          height={280}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-2 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            {formatDuration(recipe.durationMinutes, locale)}
          </span>
          <span aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1">
            <UsersIcon className="h-3.5 w-3.5" />
            {formatServings(recipe.servings, locale)}
          </span>
        </p>

        <h3 className="mt-1.5 text-sm font-bold leading-snug tracking-tight text-ink-primary">
          {recipe.title}
        </h3>

        <p className="mt-1 text-xs text-ink-secondary">
          {t("landing.estimatedCost")}{" "}
          <strong className="font-bold text-ink-primary">
            {formatRupiah(recipe.estimatedCost)}
          </strong>
        </p>

        <div className="mt-auto pt-3.5">
          <Link
            href={recipe.href}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border-subtle bg-surface text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {t("common.details")}
          </Link>
        </div>
      </div>
    </article>
  );
}
