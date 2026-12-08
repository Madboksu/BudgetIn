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
  savings: z.number().optional(),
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
