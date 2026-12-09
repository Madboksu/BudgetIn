import type { RecommendedRecipe } from "@/lib/schemas";
import type {
  PlannerPreferenceId,
  RecipeSidebarFilters,
} from "@/types/recipes";

const COOKING_STYLE_KEYWORDS: Record<string, readonly string[]> = {
  kuah: [
    "kuah",
    "sop",
    "sup",
    "soto",
    "rawon",
    "sayur",
    "lodeh",
    "gulai",
    "kari",
    "tongseng",
    "asem",
    "bakso",
    "santan",
    "kaldu",
    "opor",
    "pindang",
    "garang",
  ],
  tumis: ["tumis", "oseng", "cah", "orak", "capcay", "rica", "balado", "gongso"],
  goreng: [
    "goreng",
    "crispy",
    "krispi",
    "geprek",
    "penyet",
    "perkedel",
    "keripik",
    "kremes",
    "dadar",
    "bakar",
    "panggang",
  ],
  "kukus-rebus": [
    "kukus",
    "rebus",
    "pepes",
    "tim",
    "ungkep",
    "bacem",
    "semur",
    "rendang",
    "pindang",
    "rebusan",
  ],
};

const FLAVOR_KEYWORDS: Record<string, readonly string[]> = {
  pedas: [
    "pedas",
    "cabai",
    "cabe",
    "rawit",
    "balado",
    "sambal",
    "rica",
    "mercon",
    "geprek",
    "penyet",
    "seblak",
  ],
  gurih: [
    "gurih",
    "santan",
    "mentega",
    "bawang",
    "soto",
    "opor",
    "rawon",
    "lodeh",
    "ungkep",
    "goreng",
    "kaldu",
    "kremes",
  ],
  asin: ["asin", "teri", "garam", "tauco", "ikan asin", "telur asin"],
  manis: ["manis", "kecap", "bacem", "semur", "madu", "teriyaki", "asam manis"],
};

const MAIN_INGREDIENT_KEYWORDS: Record<string, readonly string[]> = {
  ayam: ["ayam"],
  daging: ["sapi", "kambing", "daging", "iga", "empal", "rendang", "rawon"],
  telur: ["telur", "telor"],
  "tahu-tempe": ["tahu", "tempe"],
  "ikan-udang": ["ikan", "udang", "prawn", "lele", "tongkol", "tuna", "bandeng", "cumi", "teri"],
};

function matchesAnyKeyword(haystack: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => haystack.includes(kw));
}

export function matchesRecipeFilters(
  recipe: RecommendedRecipe,
  preferences: readonly PlannerPreferenceId[],
  sidebar: RecipeSidebarFilters,
): boolean {
  const haystack =
    `${recipe.name} ${recipe.description} ${recipe.categories.join(" ")}`.toLowerCase();

  // 1. Preferensi dari popup Atur Budget (AND logic)
  for (const pref of preferences) {
    if (pref === "tanpa-daging") {
      if (
        matchesAnyKeyword(haystack, [
          "olahan ayam",
          "olahan sapi",
          "olahan kambing",
          "ayam",
          "sapi",
          "kambing",
          "daging",
        ])
      ) {
        return false;
      }
    } else if (pref === "tanpa-pedas") {
      if (matchesAnyKeyword(haystack, FLAVOR_KEYWORDS.pedas)) {
        return false;
      }
    } else if (pref === "cepat-dimasak") {
      if (recipe.cook_time_minutes > 30) {
        return false;
      }
    } else if (pref === "ramah-anak") {
      if (
        matchesAnyKeyword(haystack, [
          "pedas",
          "mercon",
          "rawit",
          "balado",
          "rica",
          "geprek",
          "sambal",
        ])
      ) {
        return false;
      }
    }
  }

  // 2. Jenis Masakan (OR di dalam grup)
  if (sidebar.cookingStyles.length > 0) {
    const matchedStyle = sidebar.cookingStyles.some((styleId) =>
      matchesAnyKeyword(haystack, COOKING_STYLE_KEYWORDS[styleId] ?? []),
    );
    if (!matchedStyle) return false;
  }

  // 3. Profil Rasa (OR di dalam grup)
  if (sidebar.flavors.length > 0) {
    const matchedFlavor = sidebar.flavors.some((flavorId) =>
      matchesAnyKeyword(haystack, FLAVOR_KEYWORDS[flavorId] ?? []),
    );
    if (!matchedFlavor) return false;
  }

  // 4. Bahan Utama (OR di dalam grup)
  if (sidebar.mainIngredients.length > 0) {
    const matchedMain = sidebar.mainIngredients.some((mainId) =>
      matchesAnyKeyword(haystack, MAIN_INGREDIENT_KEYWORDS[mainId] ?? []),
    );
    if (!matchedMain) return false;
  }

  return true;
}

export function formatServingsRangeLabel(servings: number): string {
  if (servings <= 2) return "1–2 Porsi";
  if (servings <= 4) return "3–4 Porsi";
  return "5+ Porsi";
}

export function resolveRecipeThumbnail(
  recipe: Pick<RecommendedRecipe, "name" | "categories">,
): string {
  const haystack =
    `${recipe.name} ${recipe.categories.join(" ")}`.toLowerCase();

  if (haystack.includes("rawon") || haystack.includes("sapi") || haystack.includes("kambing")) {
    return "/images/landing/recipe-rawon.svg";
  }
  if (haystack.includes("soto") || haystack.includes("kuah") || haystack.includes("sop") || haystack.includes("sup")) {
    return "/images/landing/dish-sop-bakso.svg";
  }
  if (haystack.includes("ayam")) {
    return "/images/landing/dish-ayam-kecap.svg";
  }
  if (haystack.includes("tahu") || haystack.includes("telur") || haystack.includes("telor")) {
    return "/images/landing/recipe-tahu-telor.svg";
  }
  if (haystack.includes("tempe") || haystack.includes("lodeh")) {
    return "/images/landing/dish-lodeh.svg";
  }
  if (haystack.includes("kangkung") || haystack.includes("sayur") || haystack.includes("pecel")) {
    return "/images/landing/dish-kangkung.svg";
  }
  return "/images/landing/recipe-soto.svg";
}
