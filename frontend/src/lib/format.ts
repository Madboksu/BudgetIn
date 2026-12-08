import type { IngredientPriceItem } from "@/types/landing";

const idrNumberFormatter = new Intl.NumberFormat("id-ID");

export function formatRupiah(amount: number): string {
  return `Rp ${idrNumberFormatter.format(amount)}`;
}

export function formatPricePerUnit(price: number, unit: string): string {
  return `${formatRupiah(price)}/${unit}`;
}

export function formatTrendLabel(item: IngredientPriceItem): string {
  if (item.sourceType === "community") {
    return item.marketName ?? "Pasar Lokal";
  }

  const percent = item.trendPercent ?? 0;
  const formattedPercent = Math.abs(percent).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  });

  switch (item.trendDirection) {
    case "down":
      return `Turun -${formattedPercent}%`;
    case "up":
      return `Naik +${formattedPercent}%`;
    case "stable":
    default:
      return `Stabil ${formattedPercent}%`;
  }
}
