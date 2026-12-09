import { describe, expect, it } from "vitest";
import { formatDuration, formatRupiah, formatServings } from "@/lib/format";
import {
  buildPriceDetailPath,
  buildRecipeDetailPath,
  buildRecipesPath,
} from "@/lib/routes";

describe("routes & format helpers", () => {
  it("builds recipe and price detail paths with query params", () => {
    expect(
      buildRecipeDetailPath("rec-123", { servings: 4, regionId: "reg-sby" }),
    ).toBe("/recipes/rec-123?servings=4&region_id=reg-sby");

    expect(buildPriceDetailPath("ing-1", "reg-sby")).toBe(
      "/ingredient-prices/ing-1?region_id=reg-sby",
    );

    expect(buildRecipesPath({ search: "Ayam", regionId: "reg-sby" })).toBe(
      "/recipes?search=Ayam&region_id=reg-sby",
    );
  });

  it("formats currency, duration, and servings in Indonesian locale", () => {
    expect(formatRupiah(50000)).toMatch(/Rp\s?50\.000/);
    expect(formatDuration(25)).toBe("25 mnt");
    expect(formatServings(4)).toBe("4 Porsi");
  });
});
