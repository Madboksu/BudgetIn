export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  terms: "/terms",
  prices: "/ingredient-prices",
  recipes: "/#resep",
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
