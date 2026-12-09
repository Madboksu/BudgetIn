export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  terms: "/terms",
  prices: "/ingredient-prices",
  recipes: "/recipes",
  recipesPlanner: "/recipes?plan=1",
  savedRecipes: "/saved-recipes",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export function buildPriceDetailPath(
  ingredientId: string,
  regionId?: string,
): string {
  const base = `${ROUTES.prices}/${encodeURIComponent(ingredientId)}`;
  if (!regionId) return base;
  return `${base}?region_id=${encodeURIComponent(regionId)}`;
}

export function buildRecipesPath(params?: {
  readonly plan?: boolean;
  readonly search?: string;
  readonly regionId?: string;
}): string {
  if (!params) return ROUTES.recipes;
  const qs = new URLSearchParams();
  if (params.plan) qs.set("plan", "1");
  if (params.search) qs.set("search", params.search);
  if (params.regionId) qs.set("region_id", params.regionId);
  const query = qs.toString();
  return query ? `${ROUTES.recipes}?${query}` : ROUTES.recipes;
}

export function buildRecipeDetailPath(
  recipeId: string,
  params?: {
    readonly servings?: number;
    readonly regionId?: string;
  },
): string {
  const base = `${ROUTES.recipes}/${encodeURIComponent(recipeId)}`;
  if (!params) return base;
  const qs = new URLSearchParams();
  if (params.servings && params.servings > 0) {
    qs.set("servings", String(params.servings));
  }
  if (params.regionId) {
    qs.set("region_id", params.regionId);
  }
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}
