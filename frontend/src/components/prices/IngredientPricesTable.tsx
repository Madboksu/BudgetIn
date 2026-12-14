"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { Button, TrendUpIcon } from "@/components/ui";
import { formatPriceUnit, formatRupiah } from "@/lib/format";
import { buildPriceDetailPath } from "@/lib/routes";
import type { LatestPriceItem } from "@/lib/schemas";
import { PriceSourceBadge } from "./PriceSourceBadge";

interface IngredientPricesTableProps {
  readonly items: readonly LatestPriceItem[];
  readonly showRegionColumn: boolean;
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly onResetFilters: () => void;
  readonly onRetry: () => void;
}

const SKELETON_ROWS = [1, 2, 3, 4, 5, 6, 7, 8];

export function IngredientPricesTable({
  items,
  showRegionColumn,
  isLoading,
  errorMessage,
  onResetFilters,
  onRetry,
}: IngredientPricesTableProps) {
  const { t } = useLocale();

  if (isLoading) {
    return (
      <div className="divide-y divide-border-subtle/70">
        {SKELETON_ROWS.map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 px-6 py-4"
          >
            <div className="space-y-2">
              <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
              <div className="h-3 w-28 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="h-4 w-24 animate-pulse rounded bg-surface-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="text-sm font-bold text-red-700 dark:text-red-400">
          {t("prices.tableError")}
        </p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
          {errorMessage}
        </p>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onRetry}
          className="mt-4"
        >
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="text-sm font-semibold text-ink-primary">
          {t("prices.tableEmpty")}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {t("prices.tableEmptyHint")}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetFilters}
          className="mt-4 border-border-subtle"
        >
          {t("common.resetFilter")}
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Desktop & Tablet Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-muted/65 text-xs font-semibold text-ink-secondary">
              <th scope="col" className="py-3.5 pl-6 pr-4">
                {t("prices.tableColIngredient")}
              </th>
              <th scope="col" className="px-4 py-3.5">
                {t("prices.tableColCategory")}
              </th>
              <th scope="col" className="px-4 py-3.5">
                {t("prices.tableColUnit")}
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                {t("prices.tableColPrice")}
              </th>
              <th scope="col" className="px-4 py-3.5">
                {t("prices.tableColSource")}
              </th>
              <th scope="col" className="py-3.5 pl-4 pr-6 text-right">
                {t("prices.tableColAction")}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle/80 text-sm">
            {items.map((item) => {
              const rowKey = `${item.ingredient_id}-${item.region_id}`;
              const detailHref = buildPriceDetailPath(
                item.ingredient_id,
                item.region_id,
              );

              return (
                <tr
                  key={rowKey}
                  className="transition-colors hover:bg-canvas/80"
                >
                  <td className="py-4 pl-6 pr-4">
                    <Link
                      href={detailHref}
                      className="font-semibold text-ink-primary transition-colors hover:text-brand-primary"
                    >
                      {item.ingredient_name}
                    </Link>
                    {showRegionColumn ? (
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {item.region_name}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-4 text-ink-secondary">
                    {item.category || "Umum"}
                  </td>
                  <td className="px-4 py-4 text-ink-secondary">
                    {formatPriceUnit(item.price_quantity, item.price_unit)}
                  </td>
                  <td className="px-4 py-4 text-right font-bold tabular-nums text-ink-primary">
                    {formatRupiah(item.price)}
                  </td>
                  <td className="px-4 py-4">
                    <PriceSourceBadge
                      sourceName={item.source_name}
                      observedDate={item.observed_date}
                    />
                  </td>
                  <td className="py-4 pl-4 pr-6 text-right">
                    <Link
                      href={detailHref}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                    >
                      <span>{t("prices.tableViewHistory")}</span>
                      <TrendUpIcon className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Responsive Card Rows */}
      <ul className="divide-y divide-border-subtle md:hidden">
        {items.map((item) => {
          const rowKey = `${item.ingredient_id}-${item.region_id}`;
          const detailHref = buildPriceDetailPath(
            item.ingredient_id,
            item.region_id,
          );

          return (
            <li key={rowKey} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={detailHref}
                    className="text-sm font-bold text-ink-primary hover:text-brand-primary"
                  >
                    {item.ingredient_name}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {item.category || "Umum"} •{" "}
                    {formatPriceUnit(item.price_quantity, item.price_unit)}
                    {showRegionColumn ? ` • ${item.region_name}` : ""}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-extrabold tabular-nums text-ink-primary">
                  {formatRupiah(item.price)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <PriceSourceBadge
                  sourceName={item.source_name}
                  observedDate={item.observed_date}
                />

                <Link
                  href={detailHref}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary"
                >
                  <span>Lihat Riwayat</span>
                  <TrendUpIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
