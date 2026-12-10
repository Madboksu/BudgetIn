import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatPriceDelta,
  formatServings,
  formatShortDate,
} from "../format";
import {
  DEFAULT_LOCALE,
  formatMessage,
  getDictionary,
  getLocaleInitScript,
  isLocale,
  translate,
} from "../i18n";
import {
  THEME_STORAGE_KEY,
  getThemeInitScript,
  isThemePreference,
  resolveTheme,
} from "../theme";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof value === "object" && value !== null) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("theme helpers", () => {
  it("validates supported theme preferences", () => {
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it("resolves theme preference against system dark mode", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("generates zero-FOUC init script referencing storage key", () => {
    const script = getThemeInitScript();
    expect(script).toContain(THEME_STORAGE_KEY);
    expect(script).toContain("prefers-color-scheme: dark");
    expect(script).toContain("classList.toggle");
  });
});

describe("i18n helpers and dictionaries", () => {
  it("validates supported locales and keeps default locale as id", () => {
    expect(DEFAULT_LOCALE).toBe("id");
    expect(isLocale("id")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });

  it("keeps 100% key parity between Indonesian and English dictionaries", () => {
    const idKeys = collectLeafKeys(getDictionary("id") as Record<string, unknown>);
    const enKeys = collectLeafKeys(getDictionary("en") as Record<string, unknown>);
    expect(enKeys).toEqual(idKeys);
    expect(idKeys.length).toBeGreaterThan(50);
  });

  it("translates keys and interpolates parameters for both id and en", () => {
    expect(translate("id", "landing.pricesTitle")).toBe(
      "Pantau Harga Bahan Terkini",
    );
    expect(translate("en", "landing.pricesTitle")).toBe(
      "Track Latest Ingredient Prices",
    );
    expect(
      translate("en", "prices.paginationSummary", {
        start: 1,
        end: 10,
        total: 42,
        itemLabel: "ingredients",
      }),
    ).toBe("Showing 1–10 of 42 ingredients");
    expect(formatMessage("Hello {name}", { name: "BudgetIN" })).toBe(
      "Hello BudgetIN",
    );
    expect(getLocaleInitScript()).toContain("document.documentElement.lang");
  });
});

describe("locale-aware formatting helpers", () => {
  it("formats duration, servings, delta, and dates in id and en", () => {
    expect(formatDuration(20, "id")).toBe("20 mnt");
    expect(formatDuration(20, "en")).toBe("20 min");

    expect(formatServings(2, "id")).toBe("2 Porsi");
    expect(formatServings(1, "en")).toBe("1 Serving");
    expect(formatServings(3, "en")).toBe("3 Servings");

    expect(formatPriceDelta("stable", 0, "id")).toBe("Tetap");
    expect(formatPriceDelta("stable", 0, "en")).toBe("Stable");

    expect(formatShortDate("2026-12-10", "id")).toContain("2026");
    expect(formatShortDate("2026-12-10", "en")).toContain("Dec");
  });
});
