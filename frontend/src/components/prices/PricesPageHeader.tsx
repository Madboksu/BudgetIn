"use client";

import { useLocale } from "@/components/preferences";
import { ChevronDownIcon, MapPinIcon } from "@/components/ui";
import { formatShortDate } from "@/lib/format";
import type { ApiRegion } from "@/lib/schemas";

interface PricesPageHeaderProps {
  readonly regions: readonly ApiRegion[];
  readonly selectedRegionId: string;
  readonly onRegionChange: (regionId: string) => void;
  readonly isLoadingRegions: boolean;
  readonly latestUpdateDate: string | null;
  readonly canSync: boolean;
  readonly isSyncing: boolean;
  readonly onTriggerSync: () => void;
}

export function PricesPageHeader({
  regions,
  selectedRegionId,
  onRegionChange,
  isLoadingRegions,
  latestUpdateDate,
  canSync,
  isSyncing,
  onTriggerSync,
}: PricesPageHeaderProps) {
  const { locale, t } = useLocale();
  const updateLabel = latestUpdateDate
    ? t("prices.updateWithDate", {
        date: formatShortDate(latestUpdateDate, locale),
      })
    : t("prices.latestUpdate");

  return (
    <header className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
          {t("prices.pageTitle")}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <label htmlFor="prices-region-select" className="sr-only">
              {t("prices.selectRegionAria")}
            </label>
            <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
            <select
              id="prices-region-select"
              value={selectedRegionId}
              disabled={isLoadingRegions || regions.length === 0}
              onChange={(event) => onRegionChange(event.target.value)}
              className="h-9 cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-8 pr-8 text-xs font-semibold text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 disabled:cursor-wait disabled:opacity-60 sm:text-sm"
            >
              {isLoadingRegions ? (
                <option value="">{t("prices.loadingRegions")}</option>
              ) : regions.length === 0 ? (
                <option value="">{t("prices.regionsUnavailable")}</option>
              ) : (
                <>
                  {regions.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.region_level === "provinsi"
                        ? `${region.name} (${t("prices.provinceSuffix")})`
                        : region.name}
                    </option>
                  ))}
                  <option value="all">{t("prices.allRegions")}</option>
                </>
              )}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          </div>

          <span className="inline-flex h-8 items-center rounded-full border border-border-subtle/80 bg-surface-muted px-3 text-xs font-medium text-ink-secondary">
            {updateLabel}
          </span>
        </div>
      </div>

      {canSync ? (
        <button
          type="button"
          disabled={isSyncing}
          onClick={onTriggerSync}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary bg-brand-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSyncing ? t("prices.syncing") : t("prices.syncButton")}
        </button>
      ) : null}
    </header>
  );
}
