"use client";

import { useEffect } from "react";
import { Button, CloseIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { IngredientCatalogItem } from "@/types/prices";
import { PriceDeltaBadge } from "./PriceDeltaBadge";

interface PriceHistoryModalProps {
  readonly item: IngredientCatalogItem | null;
  readonly regionLabel: string;
  readonly onClose: () => void;
}

export function PriceHistoryModal({
  item,
  regionLabel,
  onClose,
}: PriceHistoryModalProps) {
  useEffect(() => {
    if (!item) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const prices = item.history.map((point) => point.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceSpread = Math.max(maxPrice - minPrice, 1);

  const chartWidth = 420;
  const chartHeight = 132;
  const padX = 18;
  const padY = 18;

  const polylinePoints = item.history
    .map((point, index) => {
      const x =
        padX +
        (index / Math.max(item.history.length - 1, 1)) *
          (chartWidth - padX * 2);
      const y =
        chartHeight -
        padY -
        ((point.price - minPrice) / priceSpread) * (chartHeight - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-history-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <h2
              id="price-history-title"
              className="text-base font-extrabold tracking-tight text-ink-primary sm:text-lg"
            >
              Riwayat Harga — {item.name}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {item.categoryLabel} • {item.unit} • Wilayah {regionLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat harga"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-muted/60 px-4 py-3">
            <div>
              <p className="text-[11px] font-medium text-ink-muted">
                Harga Hari Ini
              </p>
              <p className="text-xl font-extrabold tabular-nums text-ink-primary">
                {formatRupiah(item.price)}
                <span className="ml-1 text-xs font-medium text-ink-muted">
                  / {item.unit}
                </span>
              </p>
            </div>
            <PriceDeltaBadge
              status={item.deltaStatus}
              amount={item.deltaAmount}
            />
          </div>

          {/* 7-day trend SVG chart */}
          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <p className="text-xs font-semibold text-ink-secondary">
              Tren 7 Hari Terakhir (Data Dummy)
            </p>
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="mt-3 h-32 w-full"
              role="img"
              aria-label={`Grafik tren harga 7 hari terakhir untuk ${item.name}`}
            >
              <polyline
                fill="none"
                stroke="#F47B20"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
              {item.history.map((point, index) => {
                const x =
                  padX +
                  (index / Math.max(item.history.length - 1, 1)) *
                    (chartWidth - padX * 2);
                const y =
                  chartHeight -
                  padY -
                  ((point.price - minPrice) / priceSpread) *
                    (chartHeight - padY * 2);
                return (
                  <circle
                    key={point.dateLabel}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="#FFFFFF"
                    stroke="#F47B20"
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>
          </div>

          {/* History list */}
          <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface">
            {[...item.history].reverse().map((point) => (
              <li
                key={point.dateLabel}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <span className="font-medium text-ink-secondary">
                  {point.dateLabel} 2026
                </span>
                <span className="font-bold tabular-nums text-ink-primary">
                  {formatRupiah(point.price)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <footer className="flex justify-end border-t border-border-subtle bg-surface-muted/50 px-5 py-3.5 sm:px-6">
          <Button type="button" variant="primary" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </footer>
      </div>
    </div>
  );
}
