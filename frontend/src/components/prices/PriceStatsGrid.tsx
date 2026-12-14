"use client";

import { useLocale } from "@/components/preferences";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { PriceDeltaStatus } from "@/types/landing";

interface PriceStatsGridProps {
  readonly currentPrice: number;
  readonly highestPrice: number;
  readonly highestDate: string;
  readonly lowestPrice: number;
  readonly lowestDate: string;
  readonly averagePrice: number;
  readonly averageLabel: string;
  readonly deltaStatus: PriceDeltaStatus;
  readonly deltaPercent: number;
}

const CHANGE_TEXT_STYLES: Record<PriceDeltaStatus, string> = {
  down: "text-status-down-ink",
  up: "text-status-up-ink",
  stable: "text-ink-secondary",
};

export function PriceStatsGrid({
  currentPrice,
  highestPrice,
  highestDate,
  lowestPrice,
  lowestDate,
  averagePrice,
  averageLabel,
  deltaStatus,
  deltaPercent,
}: PriceStatsGridProps) {
  const { locale, t } = useLocale();

  const peakDiff = Math.max(0, highestPrice - currentPrice);
  const lowDiff = Math.max(0, currentPrice - lowestPrice);
  const spread = Math.max(0, highestPrice - lowestPrice);

  const numberLocale = locale === "en" ? "en-US" : "id-ID";
  const pct = Math.abs(deltaPercent).toLocaleString(numberLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const changeLabel =
    deltaStatus === "stable"
      ? t("prices.statsChangeStable")
      : deltaStatus === "down"
        ? t("prices.statsChangeDown", { pct })
        : t("prices.statsChangeUp", { pct });

  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {/* Harga Peak / Tertinggi */}
      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <p className="text-xs text-ink-muted">{t("prices.statsPeakTitle")}</p>
          <span className="inline-flex rounded-full bg-status-up-bg px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-status-up-ink">
            {t("prices.statsPeakBadge")}
          </span>
        </div>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(highestPrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{highestDate}</p>
        {highestPrice > 0 ? (
          <p className="mt-1 text-[10px] font-medium text-status-up-ink">
            {peakDiff === 0
              ? t("prices.statsAtPeak")
              : t("prices.statsFromPeak", { amount: formatRupiah(peakDiff) })}
          </p>
        ) : null}
      </div>

      {/* Harga Terendah / Lowest */}
      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <p className="text-xs text-ink-muted">
            {t("prices.statsLowestTitle")}
          </p>
          <span className="inline-flex rounded-full bg-status-down-bg px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-status-down-ink">
            {t("prices.statsLowBadge")}
          </span>
        </div>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(lowestPrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{lowestDate}</p>
        {lowestPrice > 0 ? (
          <p className="mt-1 text-[10px] font-medium text-status-down-ink">
            {lowDiff === 0
              ? t("prices.statsAtLowest")
              : t("prices.statsFromLowest", { amount: formatRupiah(lowDiff) })}
          </p>
        ) : null}
      </div>

      {/* Rata-rata & Rentang */}
      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">{averageLabel}:</p>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(averagePrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">
          {t("prices.statsSelectedPeriod")}
        </p>
        {spread > 0 ? (
          <p className="mt-1 text-[10px] font-medium tabular-nums text-ink-secondary">
            {t("prices.statsSpreadTitle")}: {formatRupiah(spread)}
          </p>
        ) : null}
      </div>

      {/* Perubahan */}
      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">{t("prices.statsChangeTitle")}:</p>
        <p
          className={cn(
            "mt-1 text-base font-extrabold tabular-nums sm:text-lg",
            CHANGE_TEXT_STYLES[deltaStatus],
          )}
        >
          {changeLabel}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">
          {t("prices.statsFirstVsLatest")}
        </p>
      </div>
    </div>
  );
}
