import Image from "next/image";
import { cn } from "@/lib/cn";
import { formatPriceDelta, formatRupiah } from "@/lib/format";
import type { IngredientMarketItem, PriceDeltaStatus } from "@/types/landing";

interface IngredientPriceCardProps {
  readonly item: IngredientMarketItem;
}

const DELTA_BADGE_STYLES: Record<PriceDeltaStatus, string> = {
  down: "bg-status-down-bg text-status-down-ink",
  up: "bg-status-up-bg text-status-up-ink",
  stable: "bg-status-flat-bg text-status-flat-ink",
};

export function IngredientPriceCard({ item }: IngredientPriceCardProps) {
  const deltaLabel = formatPriceDelta(item.deltaStatus, item.deltaAmount);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_1px_3px_rgba(28,25,23,0.04)] transition-shadow duration-150 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
        <Image
          src={item.imageSrc}
          alt={item.imageAlt}
          width={320}
          height={240}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <h3 className="text-[13px] font-bold leading-snug tracking-tight text-ink-primary">
          {item.name} ({item.unitLabel})
        </h3>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-sm font-extrabold tracking-tight text-ink-primary">
            {formatRupiah(item.price)}
          </p>

          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
              DELTA_BADGE_STYLES[item.deltaStatus],
            )}
          >
            {deltaLabel}
          </span>
        </div>
      </div>
    </article>
  );
}
