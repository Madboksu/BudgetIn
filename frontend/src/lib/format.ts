import type { PriceDeltaStatus } from "@/types/landing";

const idrNumberFormatter = new Intl.NumberFormat("id-ID");

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatRupiah(amount: number): string {
  return `Rp ${idrNumberFormatter.format(Math.round(amount))}`;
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

export function formatPriceUnit(quantity: number, unit: string): string {
  const cleanUnit = unit.trim() || "kg";
  const formattedQty = Number.isInteger(quantity)
    ? String(quantity)
    : quantity.toLocaleString("id-ID", { maximumFractionDigits: 2 });

  return `${formattedQty} ${cleanUnit}`;
}

export function formatShortDate(dateValue: string): string {
  const trimmed = dateValue.trim();
  if (!trimmed) return "-";

  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00` : trimmed,
  );
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  return shortDateFormatter.format(parsed);
}

export function formatDuration(minutes: number): string {
  return `${minutes} mnt`;
}

export function formatServings(servings: number): string {
  return `${servings} Porsi`;
}

export function resolveIngredientImage(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("beras")) return "/images/landing/ing-beras.svg";
  if (lower.includes("telur")) return "/images/landing/ing-telur.svg";
  if (lower.includes("ayam") || lower.includes("daging")) {
    return "/images/landing/ing-ayam.svg";
  }
  if (lower.includes("cabai") || lower.includes("cabe") || lower.includes("bawang")) {
    return "/images/landing/ing-cabai.svg";
  }
  if (lower.includes("minyak") || lower.includes("gula")) {
    return "/images/landing/ing-minyak.svg";
  }
  return "/images/landing/ing-beras.svg";
}
