import { TrendDownIcon, TrendUpIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatPriceDelta } from "@/lib/format";
import type { PriceDeltaStatus } from "@/types/landing";

interface PriceDeltaBadgeProps {
  readonly status: PriceDeltaStatus;
  readonly amount: number;
}

const BADGE_STYLES: Record<PriceDeltaStatus, string> = {
  down: "bg-status-down-bg text-status-down-ink",
  up: "bg-status-up-bg text-status-up-ink",
  stable: "bg-status-flat-bg text-status-flat-ink",
};

export function PriceDeltaBadge({ status, amount }: PriceDeltaBadgeProps) {
  const label = formatPriceDelta(status, amount);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        BADGE_STYLES[status],
      )}
    >
      {status === "down" ? (
        <TrendDownIcon className="h-3.5 w-3.5" />
      ) : status === "up" ? (
        <TrendUpIcon className="h-3.5 w-3.5" />
      ) : null}
      <span>{label}</span>
    </span>
  );
}
