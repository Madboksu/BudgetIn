import { ApiError } from "@/lib/api/auth";
import {
  latestPricesResponseSchema,
  priceHistoryResponseSchema,
  regionsResponseSchema,
  syncPricesResponseSchema,
  type ApiRegion,
  type LatestPricesResponse,
  type PriceHistoryResponse,
  type SyncPricesResponse,
} from "@/lib/schemas";

interface ErrorBody {
  error?: string;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const json = (await response.json()) as ErrorBody;
    if (typeof json.error === "string" && json.error.trim().length > 0) {
      return json.error;
    }
  } catch {
    // Abaikan jika body bukan JSON
  }

  if (response.status >= 500) {
    return "Server backend belum merespons. Pastikan API Go berjalan di port 8080.";
  }

  return "Gagal memuat data harga bahan pangan.";
}

async function fetchJson(
  url: string,
  init: RequestInit = {},
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server backend. Pastikan server Go berjalan di port 8080.",
      0,
    );
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  return response.json();
}

export const DEFAULT_PIHPS_PROVINCE = "Jawa Timur";

function filterRegionsByProvince(
  regions: ApiRegion[],
  province: string,
): ApiRegion[] {
  const normalizedProvince = province.trim().toLowerCase();
  if (!normalizedProvince || normalizedProvince === "all") {
    return regions;
  }

  const provinceRow = regions.find(
    (item) =>
      item.region_level.toLowerCase() === "provinsi" &&
      item.name.trim().toLowerCase() === normalizedProvince,
  );
  if (!provinceRow) {
    return [];
  }

  return regions.filter(
    (item) =>
      item.id === provinceRow.id || item.parent_region_id === provinceRow.id,
  );
}

export async function fetchRegions(params?: {
  province?: string;
  level?: string;
  search?: string;
}): Promise<ApiRegion[]> {
  const targetProvince = params?.province ?? DEFAULT_PIHPS_PROVINCE;
  const qs = new URLSearchParams();
  if (targetProvince) qs.set("province", targetProvince);
  if (params?.level) qs.set("level", params.level);
  if (params?.search) qs.set("search", params.search);

  const query = qs.toString();
  const raw = await fetchJson(`/api/v1/regions${query ? `?${query}` : ""}`);
  const parsed = regionsResponseSchema.safeParse(raw);

  if (!parsed.success) {
    throw new ApiError("Format data wilayah dari server tidak valid.", 500);
  }

  return filterRegionsByProvince(parsed.data.data, targetProvince);
}

export interface FetchLatestPricesParams {
  readonly regionId?: string;
  readonly region?: string;
  readonly ingredientId?: string;
  readonly search?: string;
  readonly category?: string;
}

export async function fetchLatestPrices(
  params: FetchLatestPricesParams = {},
): Promise<LatestPricesResponse> {
  const qs = new URLSearchParams();
  if (params.regionId) qs.set("region_id", params.regionId);
  if (params.region) qs.set("region", params.region);
  if (params.ingredientId) qs.set("ingredient_id", params.ingredientId);
  if (params.search) qs.set("search", params.search);
  if (params.category) qs.set("category", params.category);

  const query = qs.toString();
  const raw = await fetchJson(
    `/api/v1/prices/latest${query ? `?${query}` : ""}`,
  );
  const parsed = latestPricesResponseSchema.safeParse(raw);

  if (!parsed.success) {
    throw new ApiError(
      "Format data harga bahan dari server tidak valid.",
      500,
    );
  }

  return parsed.data;
}

export async function fetchPriceHistory(params: {
  readonly ingredientId: string;
  readonly regionId: string;
  readonly days?: number;
}): Promise<PriceHistoryResponse> {
  const qs = new URLSearchParams({
    ingredient_id: params.ingredientId,
    region_id: params.regionId,
    days: String(params.days ?? 30),
  });

  const raw = await fetchJson(`/api/v1/prices/history?${qs.toString()}`);
  const parsed = priceHistoryResponseSchema.safeParse(raw);

  if (!parsed.success) {
    throw new ApiError(
      "Format data riwayat harga dari server tidak valid.",
      500,
    );
  }

  return parsed.data;
}

export function isLiveScrapedPrice(
  item: LatestPricesResponse["data"][number],
): boolean {
  const source = item.source_name.trim().toLowerCase();
  if (source.includes("lokal") || source.includes("estimasi")) {
    return false;
  }
  return !item.external_code.startsWith("local_");
}

export async function triggerPriceSync(
  province = "Jawa Timur",
): Promise<SyncPricesResponse> {
  const raw = await fetchJson("/api/v1/prices/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ province }),
  });

  const parsed = syncPricesResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("Format respons sinkronisasi harga tidak valid.", 500);
  }

  return parsed.data;
}
