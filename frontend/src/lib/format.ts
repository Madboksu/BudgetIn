import type { PriceDeltaStatus } from "@/types/landing";

const idrNumberFormatter = new Intl.NumberFormat("id-ID");

export function formatRupiah(amount: number): string {
  return `Rp ${idrNumberFormatter.format(amount)}`;
}

export function formatPriceDelta(
  status: PriceDeltaStatus,
  deltaAmount: number,
): string {
  if (status === "stable" || deltaAmount === 0) {
    return "Tetap";
  }

  const formatted = formatRupiah(Math.abs(deltaAmount));
  return status === "down" ? `- ${formatted}` : `+ ${formatted}`;
}

export function formatDuration(minutes: number): string {
  return `${minutes} mnt`;
}

export function formatServings(servings: number): string {
  return `${servings} Porsi`;
}
