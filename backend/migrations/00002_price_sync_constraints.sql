-- +goose Up
-- 1. Ingredient: tambah external_code opsional untuk mapping ke komoditas PIHPS (mis. com_1)
ALTER TABLE ingredients
    ADD COLUMN IF NOT EXISTS external_code VARCHAR(50);

ALTER TABLE ingredients
    ADD CONSTRAINT uq_ingredients_external_code UNIQUE (external_code);

CREATE INDEX IF NOT EXISTS idx_ingredients_name ON ingredients (LOWER(name));

-- 2. Region: unik per (region_level, name) agar upsert wilayah Jatim idempoten
ALTER TABLE regions
    ADD CONSTRAINT uq_regions_level_name UNIQUE (region_level, name);

CREATE INDEX IF NOT EXISTS idx_regions_parent ON regions (parent_region_id);

-- 3. DataSource: unik per name (mis. "PIHPS Bank Indonesia")
ALTER TABLE data_sources
    ADD CONSTRAINT uq_data_sources_name UNIQUE (name);

-- 4. PriceObservation: unik per (ingredient_id, region_id, source_id, observed_at) agar re-sync tidak duplikat
ALTER TABLE price_observations
    ADD CONSTRAINT uq_price_observations_key UNIQUE (ingredient_id, region_id, source_id, observed_at);

CREATE INDEX IF NOT EXISTS idx_price_obs_ingredient_region_date
    ON price_observations (ingredient_id, region_id, observed_at DESC);

CREATE INDEX IF NOT EXISTS idx_price_obs_region_date
    ON price_observations (region_id, observed_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_price_obs_region_date;
DROP INDEX IF EXISTS idx_price_obs_ingredient_region_date;
ALTER TABLE price_observations DROP CONSTRAINT IF EXISTS uq_price_observations_key;

ALTER TABLE data_sources DROP CONSTRAINT IF EXISTS uq_data_sources_name;

DROP INDEX IF EXISTS idx_regions_parent;
ALTER TABLE regions DROP CONSTRAINT IF EXISTS uq_regions_level_name;

DROP INDEX IF EXISTS idx_ingredients_name;
ALTER TABLE ingredients DROP CONSTRAINT IF EXISTS uq_ingredients_external_code;
ALTER TABLE ingredients DROP COLUMN IF EXISTS external_code;
