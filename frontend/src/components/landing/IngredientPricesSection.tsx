"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ArrowRightIcon, Button, Container, MapPinIcon } from "@/components/ui";
import { formatShortDate } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import type { IngredientMarketItem } from "@/types/landing";
import { IngredientPriceCard } from "./IngredientPriceCard";

interface IngredientPricesSectionProps {
  readonly regionName: string;
  readonly observedDateRaw: string | null;
  readonly items: readonly IngredientMarketItem[];
  readonly isLoading?: boolean;
  readonly errorMessage?: string | null;
  readonly onRetry?: () => void;
}

const SKELETON_CARDS = [1, 2, 3, 4, 5];

export function IngredientPricesSection({
  regionName,
  observedDateRaw,
  items,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: IngredientPricesSectionProps) {
  const { locale, t } = useLocale();

  const displaySubtitle = observedDateRaw
    ? t("landing.pricesSubtitleLive", {
        date: formatShortDate(observedDateRaw, locale),
      })
    : t("landing.pricesSubtitleFallback");

  return (
    <section
      id="harga-bahan"
      aria-labelledby="ingredient-prices-heading"
      className="py-6 sm:py-8"
    >
      <Container>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="ingredient-prices-heading"
              className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl"
            >
              <MapPinIcon className="h-5 w-5 text-ink-primary" />
              <span>
                {t("landing.pricesTitle")}
                {regionName ? ` (${regionName})` : ""}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">{displaySubtitle}</p>
          </div>

          <Link
            href={ROUTES.prices}
            className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:text-sm"
          >
            <span>{t("landing.pricesViewAll")}</span>
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {SKELETON_CARDS.map((card) => (
              <div
                key={card}
                className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-surface-muted" />
                <div className="space-y-2 p-3">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface px-4 py-8 text-center">
            <p className="text-sm font-semibold text-ink-primary">
              {t("prices.tableError")}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{errorMessage}</p>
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
        ) : items.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-subtle bg-surface px-4 py-8 text-center text-sm text-ink-muted">
            {t("prices.tableEmpty")}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((item) => (
              <IngredientPriceCard
                key={item.id}
                item={item}
                badgeText={t("common.liveBadge")}
              />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
