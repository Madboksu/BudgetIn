"use client";

import { useLocale } from "@/components/preferences";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui";
import { cn } from "@/lib/cn";

interface PricesPaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly totalItems: number;
  readonly itemLabel?: string;
  readonly ariaLabel?: string;
  readonly onPageChange: (page: number) => void;
}

type PaginationToken = number | "ellipsis-left" | "ellipsis-right";

function buildPaginationTokens(
  currentPage: number,
  totalPages: number,
): PaginationToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PaginationToken[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push("ellipsis-left");
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push("ellipsis-right");
  }

  tokens.push(totalPages);
  return tokens;
}

export function PricesPagination({
  currentPage,
  totalPages,
  startIndex,
  endIndex,
  totalItems,
  itemLabel,
  ariaLabel,
  onPageChange,
}: PricesPaginationProps) {
  const { t } = useLocale();
  if (totalItems === 0) return null;

  const resolvedItemLabel = itemLabel ?? t("prices.paginationItemLabel");
  const resolvedAriaLabel = ariaLabel ?? t("prices.paginationAria");
  const tokens = buildPaginationTokens(currentPage, totalPages);

  return (
    <div className="flex flex-col items-center justify-center gap-3 border-t border-border-subtle px-5 py-4 text-xs text-ink-muted sm:flex-row sm:gap-5">
      <nav aria-label={resolvedAriaLabel} className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label={t("prices.paginationPrev")}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>

        {tokens.map((token) => {
          if (typeof token !== "number") {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex h-8 w-6 items-center justify-center text-xs text-ink-muted"
              >
                …
              </span>
            );
          }

          const isActive = token === currentPage;
          return (
            <button
              key={token}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(token)}
              className={cn(
                "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                isActive
                  ? "border border-border-subtle bg-surface-muted text-ink-primary"
                  : "text-ink-secondary hover:bg-surface-muted/70 hover:text-ink-primary",
              )}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label={t("prices.paginationNext")}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </nav>

      <p className="tabular-nums text-ink-muted">
        {t("prices.paginationSummary", {
          start: startIndex,
          end: endIndex,
          total: totalItems,
          itemLabel: resolvedItemLabel,
        })}
      </p>
    </div>
  );
}
