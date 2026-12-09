import { ApiError } from "@/lib/api/auth";
import {
  favoritesListResponseSchema,
  recipeDetailResponseSchema,
  recommendRecipesResponseSchema,
  type RecipeDetailResponse,
  type RecommendRecipesResponse,
} from "@/lib/schemas";

export type RecipeSortId = "cheapest" | "most_expensive" | "fastest" | "name";

export interface FetchRecommendedRecipesParams {
  readonly search?: string;
  readonly regionId?: string;
  readonly region?: string;
  readonly category?: string;
  readonly budget?: number;
  readonly servings?: number;
  readonly sort?: RecipeSortId;
  readonly limit?: number;
}

export async function fetchRecommendedRecipes(
  params: FetchRecommendedRecipesParams = {},
): Promise<RecommendRecipesResponse> {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.regionId) qs.set("region_id", params.regionId);
  if (params.region) qs.set("region", params.region);
  if (params.category) qs.set("category", params.category);
  if (typeof params.budget === "number" && params.budget > 0) {
    qs.set("budget", String(params.budget));
  }
  if (params.servings) qs.set("servings", String(params.servings));
  if (params.sort) qs.set("sort", params.sort);
  if (params.limit) qs.set("limit", String(params.limit));

  const query = qs.toString();
  let response: Response;
  try {
    response = await fetch(
      `/api/v1/recipes/recommend${query ? `?${query}` : ""}`,
      {
        credentials: "include",
        cache: "no-store",
      },
    );
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server backend. Pastikan API Go berjalan di port 8080.",
      0,
    );
  }

  if (!response.ok) {
    throw new ApiError("Gagal memuat rekomendasi resep.", response.status);
  }

  const raw: unknown = await response.json();
  const parsed = recommendRecipesResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("Format data rekomendasi resep tidak valid.", 500);
  }

  return parsed.data;
}

export async function fetchRecipeDetail(params: {
  readonly recipeId: string;
  readonly servings?: number;
  readonly regionId?: string;
}): Promise<RecipeDetailResponse> {
  const qs = new URLSearchParams();
  if (params.servings) qs.set("servings", String(params.servings));
  if (params.regionId) qs.set("region_id", params.regionId);

  const query = qs.toString();
  let response: Response;
  try {
    response = await fetch(
      `/api/v1/recipes/${encodeURIComponent(params.recipeId)}${query ? `?${query}` : ""}`,
      {
        credentials: "include",
        cache: "no-store",
      },
    );
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server detail resep.", 0);
  }

  if (!response.ok) {
    throw new ApiError("Gagal memuat detail resep.", response.status);
  }

  const raw: unknown = await response.json();
  const parsed = recipeDetailResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("Format detail resep dari server tidak valid.", 500);
  }

  return parsed.data;
}

export async function fetchFavoriteRecipeIds(): Promise<string[]> {
  try {
    const response = await fetch("/api/v1/favorites", {
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) return [];

    const raw: unknown = await response.json();
    const parsed = favoritesListResponseSchema.safeParse(raw);
    if (!parsed.success) return [];

    return parsed.data.data.map((item) => item.recipe_id);
  } catch {
    return [];
  }
}

export async function addFavoriteRecipe(recipeId: string): Promise<void> {
  const response = await fetch(
    `/api/v1/favorites/${encodeURIComponent(recipeId)}`,
    {
      method: "POST",
      credentials: "include",
    },
  );
  if (!response.ok) {
    throw new ApiError("Silakan login untuk menyimpan resep favorit.", response.status);
  }
}

export async function removeFavoriteRecipe(recipeId: string): Promise<void> {
  const response = await fetch(
    `/api/v1/favorites/${encodeURIComponent(recipeId)}`,
    {
      method: "DELETE",
      credentials: "include",
    },
  );
  if (!response.ok) {
    throw new ApiError("Gagal menghapus resep dari favorit.", response.status);
  }
}
