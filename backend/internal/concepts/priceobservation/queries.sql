-- name: UpsertPriceObservation :one
INSERT INTO price_observations (
    ingredient_id,
    region_id,
    source_id,
    external_record_id,
    price,
    price_quantity,
    price_unit,
    observed_at
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
ON CONFLICT (ingredient_id, region_id, source_id, observed_at) DO UPDATE SET
    external_record_id = EXCLUDED.external_record_id,
    price = EXCLUDED.price,
    price_quantity = EXCLUDED.price_quantity,
    price_unit = EXCLUDED.price_unit,
    fetched_at = NOW()
RETURNING id, ingredient_id, region_id, source_id, external_record_id, price, price_quantity, price_unit, observed_at, fetched_at;

-- name: ListLatestPrices :many
SELECT DISTINCT ON (ingredient_id, region_id)
    id, ingredient_id, region_id, source_id, external_record_id,
    price, price_quantity, price_unit, observed_at, fetched_at
FROM price_observations
WHERE (sqlc.narg('region_id')::uuid IS NULL OR region_id = sqlc.narg('region_id')::uuid)
  AND (sqlc.narg('ingredient_id')::uuid IS NULL OR ingredient_id = sqlc.narg('ingredient_id')::uuid)
ORDER BY ingredient_id, region_id, observed_at DESC, fetched_at DESC;

-- name: ListPriceHistory :many
SELECT id, ingredient_id, region_id, source_id, external_record_id,
       price, price_quantity, price_unit, observed_at, fetched_at
FROM price_observations
WHERE ingredient_id = $1
  AND region_id = $2
  AND observed_at >= $3
ORDER BY observed_at ASC;

-- name: GetLatestObservationTimestamps :one
SELECT
    MAX(observed_at)::timestamp AS latest_observed_at,
    MAX(fetched_at)::timestamp AS latest_fetched_at
FROM price_observations;
