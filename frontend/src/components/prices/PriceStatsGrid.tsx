import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { PriceDeltaStatus } from "@/types/landing";

interface PriceStatsGridProps {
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

function formatChangeLabel(status: PriceDeltaStatus, percent: number): string {
  if (status === "stable") return "0,0% (Tetap)";

  const pct = Math.abs(percent).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return status === "down" ? `-${pct}% (Turun)` : `+${pct}% (Naik)`;
}

export function PriceStatsGrid({
  highestPrice,
  highestDate,
  lowestPrice,
  lowestDate,
  averagePrice,
  averageLabel,
  deltaStatus,
  deltaPercent,
}: PriceStatsGridProps) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">Harga Tertinggi:</p>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(highestPrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{highestDate}</p>
      </div>

      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">Harga Terendah:</p>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(lowestPrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{lowestDate}</p>
      </div>

      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">{averageLabel}:</p>
        <p className="mt-1 text-base font-extrabold tabular-nums text-ink-primary sm:text-lg">
          {formatRupiah(averagePrice)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">Periode terpilih</p>
      </div>

      <div className="rounded-xl border border-border-subtle/80 bg-canvas px-4 py-3.5">
        <p className="text-xs text-ink-muted">Perubahan:</p>
        <p
          className={cn(
            "mt-1 text-base font-extrabold tabular-nums sm:text-lg",
            CHANGE_TEXT_STYLES[deltaStatus],
          )}
        >
          {formatChangeLabel(deltaStatus, deltaPercent)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">Awal vs terbaru</p>
      </div>
    </div>
  );
}
