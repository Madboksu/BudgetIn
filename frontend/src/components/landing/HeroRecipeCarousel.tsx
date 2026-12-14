"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/preferences";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  SparkleIcon,
  UsersIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration, formatRupiah, formatServings } from "@/lib/format";
import type { FeaturedRecipe } from "@/types/landing";

interface HeroRecipeCarouselProps {
  readonly recipes: readonly FeaturedRecipe[];
  readonly isLoading?: boolean;
}

export function HeroRecipeCarousel({
  recipes,
  isLoading = false,
}: HeroRecipeCarouselProps) {
  const { locale, t } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        className="rounded-2xl border border-border-subtle bg-surface p-3 shadow-[0_10px_28px_rgba(28,25,23,0.07)] sm:p-3.5"
      >
        <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-surface-muted" />
        <div className="mt-3 flex items-center justify-between px-1">
          <div className="h-7 w-7 animate-pulse rounded-md bg-surface-muted" />
          <div className="h-2 w-16 animate-pulse rounded-full bg-surface-muted" />
          <div className="h-7 w-7 animate-pulse rounded-md bg-surface-muted" />
        </div>
      </div>
    );
  }

  const safeIndex = activeIndex < recipes.length ? activeIndex : 0;
  const activeRecipe = recipes[safeIndex];

  if (!activeRecipe) {
    return (
      <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface p-6 text-center">
        <p className="text-sm font-semibold text-ink-primary">
          {t("landing.inspirationEmpty")}
        </p>
      </div>
    );
  }

  function goToPrevious() {
    setActiveIndex((prev) => (prev === 0 ? recipes.length - 1 : prev - 1));
  }

  function goToNext() {
    setActiveIndex((prev) => (prev === recipes.length - 1 ? 0 : prev + 1));
  }

  return (
    <div
      aria-roledescription="carousel"
      aria-label={t("landing.carouselAriaLabel")}
      className="rounded-2xl border border-border-subtle bg-surface p-3 shadow-[0_10px_28px_rgba(28,25,23,0.07)] sm:p-3.5"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-muted">
        <Image
          src={activeRecipe.imageSrc}
          alt={activeRecipe.imageAlt}
          width={640}
          height={420}
          className="h-full w-full object-cover"
          preload
        />

        {/* Badge kiri atas */}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-3 py-1 text-[11px] font-semibold text-white shadow-sm sm:left-4 sm:top-4">
          <SparkleIcon className="h-3 w-3" />
          <span>{activeRecipe.badge}</span>
        </span>

        {/* Kartu info overlay bagian bawah */}
        <div className="absolute inset-x-3 bottom-3 flex flex-col gap-2.5 rounded-xl bg-surface/95 p-3 shadow-md backdrop-blur-sm sm:inset-x-4 sm:bottom-4 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold tracking-tight text-ink-primary sm:text-base">
              {activeRecipe.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink-secondary sm:text-xs">
              <span>
                {t("landing.carouselEstimated")}{" "}
                <strong className="font-semibold text-ink-primary">
                  {formatRupiah(activeRecipe.estimatedCost)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-border-subtle">
                •
              </span>
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5 text-ink-muted" />
                {formatDuration(activeRecipe.durationMinutes, locale)}
              </span>
              <span aria-hidden="true" className="text-border-subtle">
                •
              </span>
              <span className="inline-flex items-center gap-1">
                <UsersIcon className="h-3.5 w-3.5 text-ink-muted" />
                {formatServings(activeRecipe.servings, locale)}
              </span>
            </p>
          </div>

          <Link
            href={activeRecipe.href}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:h-9"
          >
            <span>{t("landing.carouselViewRecipe")}</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Kontrol navigasi carousel */}
      <div className="mt-3 flex items-center justify-between px-1">
        <button
          type="button"
          onClick={goToPrevious}
          aria-label={t("landing.carouselPrev")}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <ChevronLeftIcon className="h-3.5 w-3.5" />
        </button>

        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label={t("landing.carouselSelectSlide")}
        >
          {recipes.map((recipe, index) => {
            const isSelected = index === activeIndex;
            return (
              <button
                key={recipe.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={t("landing.carouselShowRecipe", {
                  title: recipe.title,
                })}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "h-2 cursor-pointer rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                  isSelected
                    ? "w-5 bg-brand-primary"
                    : "w-2 bg-border-subtle hover:bg-ink-muted/50",
                )}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={goToNext}
          aria-label={t("landing.carouselNext")}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
