import type { RecipeSortId } from "@/lib/api/recipes";

export type ServingsPresetId = "1-2" | "3-4" | "5+";

export interface ServingsPreset {
  readonly id: ServingsPresetId;
  readonly label: string;
  readonly value: number;
}

export const SERVINGS_PRESETS: readonly ServingsPreset[] = [
  { id: "1-2", label: "1–2 Porsi", value: 2 },
  { id: "3-4", label: "3–4 Porsi", value: 4 },
  { id: "5+", label: "5+ Porsi", value: 6 },
];

export const BUDGET_PRESETS: readonly number[] = [25000, 50000, 75000, 100000];

export type PlannerPreferenceId =
  | "tanpa-daging"
  | "tanpa-pedas"
  | "cepat-dimasak"
  | "ramah-anak";

export interface FilterCheckboxOption {
  readonly id: string;
  readonly label: string;
}

export const PLANNER_PREFERENCES: readonly FilterCheckboxOption[] = [
  { id: "tanpa-daging", label: "Tanpa Daging" },
  { id: "tanpa-pedas", label: "Tanpa Pedas" },
  { id: "cepat-dimasak", label: "Cepat Dimasak" },
  { id: "ramah-anak", label: "Ramah Anak" },
];

export const COOKING_STYLE_OPTIONS: readonly FilterCheckboxOption[] = [
  { id: "kuah", label: "Kuah" },
  { id: "tumis", label: "Tumis" },
  { id: "goreng", label: "Goreng" },
  { id: "kukus-rebus", label: "Kukus & Rebus" },
];

export const FLAVOR_PROFILE_OPTIONS: readonly FilterCheckboxOption[] = [
  { id: "pedas", label: "Pedas" },
  { id: "gurih", label: "Gurih" },
  { id: "asin", label: "Asin" },
  { id: "manis", label: "Manis" },
];

export const MAIN_INGREDIENT_OPTIONS: readonly FilterCheckboxOption[] = [
  { id: "ayam", label: "Ayam" },
  { id: "daging", label: "Daging" },
  { id: "telur", label: "Telur" },
  { id: "tahu-tempe", label: "Tahu & Tempe" },
  { id: "ikan-udang", label: "Ikan & Udang" },
];

export interface RecipeSortOption {
  readonly id: RecipeSortId;
  readonly label: string;
}

export const RECIPE_SORT_OPTIONS: readonly RecipeSortOption[] = [
  { id: "cheapest", label: "Paling Hemat" },
  { id: "most_expensive", label: "Estimasi Tertinggi" },
  { id: "fastest", label: "Paling Cepat" },
  { id: "name", label: "Nama (A–Z)" },
];

export interface BudgetPlanState {
  readonly budget: number;
  readonly servings: number;
  readonly regionId: string;
  readonly preferences: readonly PlannerPreferenceId[];
}

export interface RecipeSidebarFilters {
  readonly cookingStyles: readonly string[];
  readonly flavors: readonly string[];
  readonly mainIngredients: readonly string[];
}

export const RECIPES_PER_PAGE = 9;
