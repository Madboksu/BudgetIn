import type { Locale } from "@/lib/i18n/config";
import type { PriceDeltaStatus } from "@/types/landing";

const idrNumberFormatter = new Intl.NumberFormat("id-ID");

const shortDateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  id: new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }),
  en: new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }),
};

export function formatRupiah(amount: number): string {
  return `Rp ${idrNumberFormatter.format(Math.round(amount))}`;
}

export function formatPriceDelta(
  status: PriceDeltaStatus,
  deltaAmount: number,
  locale: Locale = "id",
): string {
  if (status === "stable" || deltaAmount === 0) {
    return locale === "en" ? "Stable" : "Tetap";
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

export function formatShortDate(
  dateValue: string,
  locale: Locale = "id",
): string {
  const trimmed = dateValue.trim();
  if (!trimmed) return "-";

  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00` : trimmed,
  );
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  return shortDateFormatters[locale].format(parsed);
}

export function formatDuration(minutes: number, locale: Locale = "id"): string {
  return locale === "en" ? `${minutes} min` : `${minutes} mnt`;
}

export function formatServings(servings: number, locale: Locale = "id"): string {
  if (locale === "en") {
    return servings === 1 ? "1 Serving" : `${servings} Servings`;
  }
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
