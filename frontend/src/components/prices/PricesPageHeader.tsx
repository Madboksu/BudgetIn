"use client";

import { ChevronDownIcon, MapPinIcon } from "@/components/ui";
import type { PriceRegionOption } from "@/types/prices";

interface PricesPageHeaderProps {
  readonly regions: readonly PriceRegionOption[];
  readonly selectedRegion: string;
  readonly onRegionChange: (region: string) => void;
}

export function PricesPageHeader({
  regions,
  selectedRegion,
  onRegionChange,
}: PricesPageHeaderProps) {
  return (
    <header className="mt-2.5 flex flex-wrap items-center gap-3">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
        Daftar Harga Bahan Pangan
      </h1>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <label htmlFor="prices-region-select" className="sr-only">
            Pilih wilayah harga bahan pangan
          </label>
          <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
          <select
            id="prices-region-select"
            value={selectedRegion}
            onChange={(event) => onRegionChange(event.target.value)}
            className="h-9 cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-8 pr-8 text-xs font-semibold text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 sm:text-sm"
          >
            {regions.map((region) => (
              <option key={region.value} value={region.value}>
                {region.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        </div>

        <span className="inline-flex h-8 items-center rounded-full border border-border-subtle/80 bg-surface-muted px-3 text-xs font-medium text-ink-secondary">
          Update Hari Ini
        </span>
      </div>
    </header>
  );
}
