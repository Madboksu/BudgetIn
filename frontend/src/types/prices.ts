export type PriceSortId =
  | "name-asc"
  | "price-asc"
  | "price-desc"
  | "category-asc";

export interface PriceSortOption {
  readonly id: PriceSortId;
  readonly label: string;
}

export const PRICE_SORT_OPTIONS: readonly PriceSortOption[] = [
  { id: "name-asc", label: "Nama (A–Z)" },
  { id: "price-asc", label: "Harga Termurah" },
  { id: "price-desc", label: "Harga Termahal" },
  { id: "category-asc", label: "Kategori (A–Z)" },
];

export const ITEMS_PER_PAGE = 8;
