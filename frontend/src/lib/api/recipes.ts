import { ApiError } from "@/lib/api/auth";
import {
  recommendRecipesResponseSchema,
  type RecommendRecipesResponse,
} from "@/lib/schemas";

export interface FetchRecommendedRecipesParams {
  readonly search?: string;
  readonly regionId?: string;
  readonly budget?: number;
  readonly servings?: number;
  readonly limit?: number;
}

export async function fetchRecommendedRecipes(
  params: FetchRecommendedRecipesParams = {},
): Promise<RecommendRecipesResponse> {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.regionId) qs.set("region_id", params.regionId);
  if (typeof params.budget === "number" && params.budget > 0) {
    qs.set("budget", String(params.budget));
  }
  if (params.servings) qs.set("servings", String(params.servings));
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
    throw new ApiError("Tidak dapat terhubung ke server resep.", 0);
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
