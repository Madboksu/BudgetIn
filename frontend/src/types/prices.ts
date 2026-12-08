import type { PriceDeltaStatus } from "./landing";

export type IngredientCategoryId =
  | "all"
  | "beras-serealia"
  | "daging-unggas"
  | "telur"
  | "sayuran"
  | "bumbu-rempah"
  | "minyak-sembako";

export interface IngredientCategoryOption {
  readonly id: IngredientCategoryId;
  readonly label: string;
}

export type PriceSortId =
  | "popular"
  | "price-asc"
  | "price-desc"
  | "name-asc"
  | "change-desc";

export interface PriceSortOption {
  readonly id: PriceSortId;
  readonly label: string;
}

export interface PriceRegionOption {
  readonly value: string;
  readonly label: string;
  readonly multiplier: number;
}

export interface PriceHistoryPoint {
  readonly dateLabel: string;
  readonly price: number;
}

export interface IngredientCatalogItem {
  readonly id: string;
  readonly name: string;
  readonly categoryId: Exclude<IngredientCategoryId, "all">;
  readonly categoryLabel: string;
  readonly unit: string;
  readonly price: number;
  readonly deltaStatus: PriceDeltaStatus;
  readonly deltaAmount: number;
  readonly popularityRank: number;
  readonly history: readonly PriceHistoryPoint[];
}
