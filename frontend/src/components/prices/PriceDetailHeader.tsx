"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ArrowLeftIcon, MapPinIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatPriceUnit, formatRupiah, formatShortDate } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import type { PriceDeltaStatus } from "@/types/landing";

interface PriceDetailHeaderProps {
  readonly ingredientName: string;
  readonly regionName: string;
  readonly sourceName: string;
  readonly latestDate: string | null;
  readonly currentPrice: number;
  readonly unitQuantity: number;
  readonly unitLabel: string;
  readonly deltaStatus: PriceDeltaStatus;
  readonly deltaAmount: number;
  readonly deltaPercent: number;
}

const DELTA_PILL_STYLES: Record<PriceDeltaStatus, string> = {
  down: "bg-status-down-bg text-status-down-ink",
  up: "bg-status-up-bg text-status-up-ink",
  stable: "bg-status-flat-bg text-status-flat-ink",
};

export function PriceDetailHeader({
  ingredientName,
  regionName,
  sourceName,
  latestDate,
  currentPrice,
  unitQuantity,
  unitLabel,
  deltaStatus,
  deltaAmount,
  deltaPercent,
}: PriceDetailHeaderProps) {
  const { locale, t } = useLocale();
  const unitDisplay =
    unitQuantity === 1
      ? unitLabel
      : formatPriceUnit(unitQuantity, unitLabel);

  const deltaSummary = (() => {
    if (deltaStatus === "stable" || deltaAmount === 0) {
      return t("common.stable");
    }
    const pct = Math.abs(deltaPercent).toLocaleString(
      locale === "en" ? "en-US" : "id-ID",
      {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      },
    );
    const sign = deltaStatus === "down" ? "-" : "+";
    const arrow = deltaStatus === "down" ? "▼" : "▲";
    return `${arrow} ${sign}${formatRupiah(deltaAmount)} (${sign}${pct}%)`;
  })();

  return (
    <header className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
      <div className="lg:col-span-8">
        <Link
          href={ROUTES.prices}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>{t("prices.detailBackToList")}</span>
        </Link>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
          {t("prices.detailHeadingPrefix")} {ingredientName}
        </h1>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-1 font-semibold text-ink-primary">
            <MapPinIcon className="h-3.5 w-3.5 text-ink-secondary" />
            <span>{regionName}</span>
          </span>

          <span>
            {sourceName}
            {latestDate
              ? ` • ${t("prices.updateWithDate", { date: formatShortDate(latestDate, locale) })}`
              : ""}
          </span>
        </div>
      </div>

      {/* Kartu Ringkasan Harga Hari Ini */}
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] lg:col-span-4">
        <p className="text-xs font-medium text-ink-muted">
          {t("prices.detailTodayPrice")}
        </p>

        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-2xl font-extrabold tracking-tight tabular-nums text-ink-primary sm:text-[28px]">
            {formatRupiah(currentPrice)}
            <span className="ml-1 text-sm font-medium text-ink-muted">
              / {unitDisplay}
            </span>
          </p>

          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
              DELTA_PILL_STYLES[deltaStatus],
            )}
          >
            {deltaSummary}
          </span>
        </div>
      </div>
    </header>
  );
}
