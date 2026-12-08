export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  terms: "/terms",
  prices: "/#harga-bahan",
  recipes: "/#resep",
  planner: "/#buat-menu",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
