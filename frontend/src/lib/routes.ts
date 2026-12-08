export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  terms: "/terms",
  prices: "/ingredient-prices",
  recipes: "/#resep",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
