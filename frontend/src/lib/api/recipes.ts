import { ApiError } from "@/lib/api/auth";
import { cachedFetch, invalidateCacheByPrefix } from "@/lib/api/cache";
import {
  favoriteRecipeItemSchema,
  favoritesListResponseSchema,
  recipeDetailResponseSchema,
  recommendRecipesResponseSchema,
  type FavoriteRecipeItem,
  type FavoritesListResponse,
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
  readonly bypassCache?: boolean;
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
  const cacheKey = `recipes:recommend:${query}`;
  const run = async () => {
    let response: Response;
    try {
      response = await fetch(
        `/api/v1/recipes/recommend${query ? `?${query}` : ""}`,
        {
          credentials: "include",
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
  };

  if (params.bypassCache) {
    invalidateCacheByPrefix("recipes:recommend:");
    return run();
  }
  return cachedFetch(cacheKey, run, 3 * 60 * 1000);
}

export async function fetchRecipeDetail(params: {
  readonly recipeId: string;
  readonly servings?: number;
  readonly regionId?: string;
  readonly bypassCache?: boolean;
}): Promise<RecipeDetailResponse> {
  const qs = new URLSearchParams();
  if (params.servings) qs.set("servings", String(params.servings));
  if (params.regionId) qs.set("region_id", params.regionId);

  const query = qs.toString();
  const cacheKey = `recipes:detail:${params.recipeId}:${query}`;
  const run = async () => {
    let response: Response;
    try {
      response = await fetch(
        `/api/v1/recipes/${encodeURIComponent(params.recipeId)}${query ? `?${query}` : ""}`,
        {
          credentials: "include",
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
  };

  if (params.bypassCache) {
    invalidateCacheByPrefix(`recipes:detail:${params.recipeId}:`);
    return run();
  }
  return cachedFetch(cacheKey, run, 3 * 60 * 1000);
}

export async function fetchSavedRecipes(params?: {
  readonly servings?: number;
  readonly regionId?: string;
  readonly region?: string;
}): Promise<FavoritesListResponse> {
  const qs = new URLSearchParams();
  if (params?.servings) qs.set("servings", String(params.servings));
  if (params?.regionId) qs.set("region_id", params.regionId);
  if (params?.region) qs.set("region", params.region);

  const query = qs.toString();
  let response: Response;
  try {
    response = await fetch(`/api/v1/favorites${query ? `?${query}` : ""}`, {
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server resep tersimpan.", 0);
  }

  if (response.status === 401) {
    throw new ApiError("Silakan login untuk melihat resep tersimpan.", 401);
  }

  if (!response.ok) {
    throw new ApiError("Gagal memuat daftar resep tersimpan.", response.status);
  }

  const raw: unknown = await response.json();
  const parsed = favoritesListResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("Format daftar resep tersimpan tidak valid.", 500);
  }

  return parsed.data;
}

export async function fetchFavoriteRecipeIds(): Promise<string[]> {
  try {
    const res = await fetchSavedRecipes();
    return res.data.map((item) => item.recipe_id);
  } catch {
    return [];
  }
}

export async function addFavoriteRecipe(
  recipeId: string,
  servings = 2,
): Promise<void> {
  const response = await fetch(
    `/api/v1/favorites/${encodeURIComponent(recipeId)}`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ servings }),
    },
  );
  if (!response.ok) {
    throw new ApiError("Silakan login untuk menyimpan resep favorit.", response.status);
  }
}

export async function updateFavoriteServings(params: {
  readonly recipeId: string;
  readonly servings: number;
  readonly regionId?: string;
  readonly region?: string;
}): Promise<FavoriteRecipeItem> {
  const qs = new URLSearchParams();
  if (params.regionId) qs.set("region_id", params.regionId);
  if (params.region) qs.set("region", params.region);
  const query = qs.toString();

  const response = await fetch(
    `/api/v1/favorites/${encodeURIComponent(params.recipeId)}${query ? `?${query}` : ""}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ servings: params.servings }),
    },
  );
  if (!response.ok) {
    throw new ApiError("Gagal memperbarui porsi resep tersimpan.", response.status);
  }

  const raw: unknown = await response.json();
  const parsed = favoriteRecipeItemSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("Format pembaruan porsi tidak valid.", 500);
  }
  return parsed.data;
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
