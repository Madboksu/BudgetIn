import { z } from "zod";

export const apiRegionSchema = z.object({
  id: z.string(),
  parent_region_id: z.string().optional(),
  name: z.string(),
  region_level: z.string(),
  external_code: z.string().optional(),
});

export type ApiRegion = z.infer<typeof apiRegionSchema>;

export const regionsResponseSchema = z.object({
  total: z.number(),
  data: z.array(apiRegionSchema),
});

export type RegionsResponse = z.infer<typeof regionsResponseSchema>;

export const latestPriceItemSchema = z.object({
  ingredient_id: z.string(),
  ingredient_name: z.string(),
  category: z.string().optional().default(""),
  external_code: z.string().optional().default(""),
  region_id: z.string(),
  region_name: z.string(),
  region_level: z.string(),
  price: z.number(),
  price_quantity: z.number(),
  price_unit: z.string(),
  observed_date: z.string(),
  fetched_at: z.string(),
  source_name: z.string().optional().default(""),
});

export type LatestPriceItem = z.infer<typeof latestPriceItemSchema>;

export const latestPricesResponseSchema = z.object({
  sumber: z.string(),
  tanggal_update: z.string().nullable().optional(),
  disclaimer: z.string(),
  total: z.number(),
  data: z.array(latestPriceItemSchema),
});

export type LatestPricesResponse = z.infer<typeof latestPricesResponseSchema>;

export const priceHistoryPointSchema = z.object({
  date: z.string(),
  price: z.number(),
  quantity: z.number(),
  unit: z.string(),
  fetched_at: z.string(),
});

export type ApiPriceHistoryPoint = z.infer<typeof priceHistoryPointSchema>;

export const priceHistoryResponseSchema = z.object({
  sumber: z.string(),
  disclaimer: z.string(),
  ingredient: z.object({
    id: z.string(),
    name: z.string(),
    category: z.string().optional().default(""),
    base_unit: z.string().optional().default(""),
    external_code: z.string().optional().default(""),
  }),
  region: apiRegionSchema,
  history: z.array(priceHistoryPointSchema),
});

export type PriceHistoryResponse = z.infer<typeof priceHistoryResponseSchema>;

export const syncPricesSummarySchema = z.object({
  province: z.string(),
  source: z.string(),
  observation_date: z.string(),
  ingredients_upserted: z.number(),
  regions_upserted: z.number(),
  prices_upserted: z.number(),
  duration_ms: z.number(),
});

export const syncPricesResponseSchema = z.object({
  message: z.string(),
  summary: syncPricesSummarySchema,
});

export type SyncPricesResponse = z.infer<typeof syncPricesResponseSchema>;
