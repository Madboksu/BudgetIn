import { z } from "zod";
import { apiRegionSchema } from "./prices.schema";

export const recommendedRecipeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional().default(""),
  image_url: z.string().optional().default(""),
  cook_time_minutes: z.number(),
  base_servings: z.number(),
  target_servings: z.number(),
  categories: z.array(z.string()).default([]),
  estimated_cost: z.number(),
  savings: z.number().optional().default(0),
  matched_ingredients: z.number(),
  total_ingredients: z.number(),
});

export type RecommendedRecipe = z.infer<typeof recommendedRecipeSchema>;

export const recommendRecipesResponseSchema = z.object({
  budget: z.number(),
  servings: z.number(),
  region: apiRegionSchema.nullable().optional(),
  sumber_harga: z.string(),
  total: z.number(),
  data: z.array(recommendedRecipeSchema),
});

export type RecommendRecipesResponse = z.infer<
  typeof recommendRecipesResponseSchema
>;

export const recipeIngredientDetailSchema = z.object({
  raw_name: z.string(),
  scaled_quantity: z.number(),
  unit: z.string(),
  match_status: z.string(),
  ingredient_id: z.string().optional().default(""),
  estimated_price: z.number(),
});

export type RecipeIngredientDetail = z.infer<
  typeof recipeIngredientDetailSchema
>;

export const recipeDetailResponseSchema = z.object({
  recipe: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().optional().default(""),
    steps: z.string().optional().default(""),
    meal_type: z.string().optional().default(""),
    base_servings: z.number(),
    cook_time_minutes: z.number(),
    image_url: z.string().optional().default(""),
  }),
  target_servings: z.number(),
  region: apiRegionSchema.nullable().optional(),
  categories: z.array(z.string()).default([]),
  estimated_cost: z.number(),
  ingredients: z.array(recipeIngredientDetailSchema).default([]),
  sumber_harga: z.string(),
});

export type RecipeDetailResponse = z.infer<typeof recipeDetailResponseSchema>;

export const budgetPlannerSchema = z.object({
  budget: z
    .number({ error: "Masukkan nominal budget yang valid." })
    .min(5000, "Budget minimal Rp 5.000.")
    .max(5000000, "Budget maksimal Rp 5.000.000."),
  servings: z.number().int().min(1).max(20),
  regionId: z.string().min(1, "Silakan pilih wilayah belanja."),
  preferences: z.array(z.string()),
});

export type BudgetPlannerInput = z.infer<typeof budgetPlannerSchema>;

export const favoriteRecipeItemSchema = z.object({
  recipe_id: z.string(),
  name: z.string().optional().default(""),
  description: z.string().optional().default(""),
  image_url: z.string().optional().default(""),
  cook_time_minutes: z.number().optional().default(20),
  base_servings: z.number().optional().default(2),
  saved_servings: z.number().optional().default(2),
  target_servings: z.number().optional().default(2),
  categories: z.array(z.string()).optional().default([]),
  estimated_cost: z.number().optional().default(0),
  matched_ingredients: z.number().optional().default(0),
  total_ingredients: z.number().optional().default(0),
  favorited_at: z.string().optional().default(""),
});

export type FavoriteRecipeItem = z.infer<typeof favoriteRecipeItemSchema>;

export const favoritesListResponseSchema = z.object({
  total: z.number(),
  data: z.array(favoriteRecipeItemSchema),
});

export type FavoritesListResponse = z.infer<typeof favoritesListResponseSchema>;
