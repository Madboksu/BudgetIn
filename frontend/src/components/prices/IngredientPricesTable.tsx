"use client";

import { Button, TrendUpIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { IngredientCatalogItem } from "@/types/prices";
import { PriceDeltaBadge } from "./PriceDeltaBadge";

interface IngredientPricesTableProps {
  readonly items: readonly IngredientCatalogItem[];
  readonly onSelectHistory: (item: IngredientCatalogItem) => void;
  readonly onResetFilters: () => void;
}

export function IngredientPricesTable({
  items,
  onSelectHistory,
  onResetFilters,
}: IngredientPricesTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="text-sm font-semibold text-ink-primary">
          Bahan pangan tidak ditemukan
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Coba ubah kata kunci pencarian atau pilih kategori lain.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetFilters}
          className="mt-4 border-border-subtle"
        >
          Reset Filter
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
                Bahan Pangan
              </th>
              <th scope="col" className="px-4 py-3.5">
                Kategori
              </th>
              <th scope="col" className="px-4 py-3.5">
                Satuan
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Harga Hari Ini
              </th>
              <th scope="col" className="px-4 py-3.5">
                Perubahan
              </th>
              <th scope="col" className="py-3.5 pl-4 pr-6 text-right">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle/80 text-sm">
            {items.map((item) => (
              <tr
                key={item.id}
                className="transition-colors hover:bg-canvas/80"
              >
                <td className="py-4 pl-6 pr-4 font-semibold text-ink-primary">
                  {item.name}
                </td>
                <td className="px-4 py-4 text-ink-secondary">
                  {item.categoryLabel}
                </td>
                <td className="px-4 py-4 text-ink-secondary">{item.unit}</td>
                <td className="px-4 py-4 text-right font-bold tabular-nums text-ink-primary">
                  {formatRupiah(item.price)}
                </td>
                <td className="px-4 py-4">
                  <PriceDeltaBadge
                    status={item.deltaStatus}
                    amount={item.deltaAmount}
                  />
                </td>
                <td className="py-4 pl-4 pr-6 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectHistory(item)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                  >
                    <span>Lihat Riwayat</span>
                    <TrendUpIcon className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Responsive Card Rows */}
      <ul className="divide-y divide-border-subtle md:hidden">
        {items.map((item) => (
          <li key={item.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-ink-primary">
                  {item.name}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.categoryLabel} • {item.unit}
                </p>
              </div>

              <p className="text-sm font-extrabold tabular-nums text-ink-primary">
                {formatRupiah(item.price)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2">
              <PriceDeltaBadge
                status={item.deltaStatus}
                amount={item.deltaAmount}
              />

              <button
                type="button"
                onClick={() => onSelectHistory(item)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary"
              >
                <span>Lihat Riwayat</span>
                <TrendUpIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
