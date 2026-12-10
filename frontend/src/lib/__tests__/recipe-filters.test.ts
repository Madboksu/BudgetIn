import { describe, expect, it } from "vitest";
import {
  formatServingsRangeLabel,
  matchesRecipeFilters,
  resolveRecipeThumbnail,
} from "@/lib/recipe-filters";
import type { RecommendedRecipe } from "@/lib/schemas";

const sampleChickenSpicy: RecommendedRecipe = {
  id: "rec-1",
  name: "Ayam Goreng Sambal Pedas",
  description: "Ayam goreng renyah dengan sambal cabai rawit gurih.",
  image_url: "",
  cook_time_minutes: 35,
  base_servings: 2,
  target_servings: 2,
  categories: ["Olahan Ayam", "Masakan Rumahan"],
  estimated_cost: 28000,
  savings: 22000,
  matched_ingredients: 4,
  total_ingredients: 6,
};

const sampleTofuQuick: RecommendedRecipe = {
  id: "rec-2",
  name: "Tumis Tahu Kecap Manis",
  description: "Tumisan tahu gurih manis praktis untuk keluarga.",
  image_url: "",
  cook_time_minutes: 15,
  base_servings: 2,
  target_servings: 2,
  categories: ["Olahan Tahu", "Masakan Rumahan"],
  estimated_cost: 12000,
  savings: 38000,
  matched_ingredients: 3,
  total_ingredients: 5,
};

describe("recipe-filters helpers", () => {
  it("filters out meat & spicy dishes when preferences are active", () => {
    const emptySidebar = {
      cookingStyles: [],
      flavors: [],
      mainIngredients: [],
    };

    expect(
      matchesRecipeFilters(sampleChickenSpicy, ["tanpa-daging"], emptySidebar),
    ).toBe(false);
    expect(
      matchesRecipeFilters(sampleChickenSpicy, ["tanpa-pedas"], emptySidebar),
    ).toBe(false);
    expect(
      matchesRecipeFilters(
        sampleTofuQuick,
        ["tanpa-daging", "tanpa-pedas", "cepat-dimasak"],
        emptySidebar,
      ),
    ).toBe(true);
  });

  it("matches sidebar cooking style, flavor, and main ingredient filters", () => {
    expect(
      matchesRecipeFilters(sampleChickenSpicy, [], {
        cookingStyles: ["goreng"],
        flavors: ["pedas"],
        mainIngredients: ["ayam"],
      }),
    ).toBe(true);

    expect(
      matchesRecipeFilters(sampleTofuQuick, [], {
        cookingStyles: ["kuah"],
        flavors: [],
        mainIngredients: [],
      }),
    ).toBe(false);
  });

  it("formats servings range labels and resolves thumbnails", () => {
    expect(formatServingsRangeLabel(2)).toBe("1–2 Porsi");
    expect(formatServingsRangeLabel(4)).toBe("3–4 Porsi");
    expect(formatServingsRangeLabel(6)).toBe("5+ Porsi");

    expect(resolveRecipeThumbnail(sampleChickenSpicy)).toBe(
      "/images/landing/dish-ayam-kecap.svg",
    );
    expect(resolveRecipeThumbnail(sampleTofuQuick)).toBe(
      "/images/landing/recipe-tahu-telor.svg",
    );
  });
});
