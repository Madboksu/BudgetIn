"use client";

import { useLocale } from "@/components/preferences";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";

interface PriceSourceBadgeProps {
  readonly sourceName: string;
  readonly observedDate: string;
}

export function PriceSourceBadge({
  sourceName,
  observedDate,
}: PriceSourceBadgeProps) {
  const { locale } = useLocale();
  const isOfficialPIHPS =
    !sourceName.trim() || sourceName.toLowerCase().includes("pihps");
  const compactSource = isOfficialPIHPS ? "PIHPS BI" : sourceName.trim();

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
          isOfficialPIHPS
            ? "bg-status-down-bg text-status-down-ink"
            : "bg-brand-soft text-brand-primary",
        )}
      >
        {compactSource}
      </span>
      <span className="text-[11px] text-ink-muted whitespace-nowrap">
        {formatShortDate(observedDate, locale)}
      </span>
    </div>
  );
}
