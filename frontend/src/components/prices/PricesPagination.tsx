"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui";
import { cn } from "@/lib/cn";

interface PricesPaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly totalItems: number;
  readonly onPageChange: (page: number) => void;
}

export function PricesPagination({
  currentPage,
  totalPages,
  startIndex,
  endIndex,
  totalItems,
  onPageChange,
}: PricesPaginationProps) {
  if (totalItems === 0) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="flex flex-col items-center justify-center gap-3 border-t border-border-subtle px-5 py-4 text-xs text-ink-muted sm:flex-row sm:gap-5">
      <nav aria-label="Navigasi halaman daftar harga" className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>

        {pageNumbers.map((page) => {
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(page)}
              className={cn(
                "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                isActive
                  ? "border border-border-subtle bg-surface-muted text-ink-primary"
                  : "text-ink-secondary hover:bg-surface-muted/70 hover:text-ink-primary",
              )}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman berikutnya"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </nav>

      <p className="tabular-nums text-ink-muted">
        Menampilkan {startIndex}–{endIndex} dari {totalItems} bahan pangan
      </p>
    </div>
  );
}
