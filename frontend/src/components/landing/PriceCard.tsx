import { CheckIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatPricePerUnit, formatTrendLabel } from "@/lib/format";
import type { IngredientPriceItem } from "@/types/landing";

interface PriceCardProps {
  readonly item: IngredientPriceItem;
}

export function PriceCard({ item }: PriceCardProps) {
  const isHighlighted = Boolean(item.isHighlighted);
  const priceLabel = formatPricePerUnit(item.price, item.unit);
  const metaDetail = formatTrendLabel(item);

  return (
    <article
      className={cn(
        "flex flex-col justify-between rounded-xl border px-4 py-3.5 transition-colors duration-150",
        isHighlighted
          ? "border-brand-border bg-brand-soft hover:border-brand-primary/60"
          : "border-border-subtle bg-surface-muted hover:border-border-subtle/80 hover:bg-[#f0f1f4]",
      )}
    >
      <h3
        className={cn(
          "text-[13px] font-bold leading-snug tracking-tight",
          isHighlighted ? "text-brand-primary" : "text-ink-primary",
        )}
      >
        <span>{item.ingredientName}</span>
        <span aria-hidden="true" className="mx-1.5 opacity-60">
          •
        </span>
        <span className="whitespace-nowrap">{priceLabel}</span>
      </h3>

      <p
        className={cn(
          "mt-1.5 flex flex-wrap items-center gap-x-1 text-[11px] leading-snug",
          isHighlighted ? "font-medium text-brand-primary" : "text-ink-muted",
        )}
      >
        <span className="inline-flex items-center gap-0.5">
          {item.sourceLabel}
          {item.isVerified ? (
            <CheckIcon className="h-3 w-3 text-brand-primary" />
          ) : null}
        </span>
        <span aria-hidden="true">•</span>
        <span>{metaDetail}</span>
      </p>
    </article>
  );
}
