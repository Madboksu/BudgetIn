-- name: UpsertRegion :one
INSERT INTO regions (parent_region_id, name, region_level, external_code)
VALUES ($1, $2, $3, $4)
ON CONFLICT (region_level, name) DO UPDATE SET
    parent_region_id = COALESCE(EXCLUDED.parent_region_id, regions.parent_region_id),
    external_code = COALESCE(EXCLUDED.external_code, regions.external_code)
RETURNING id, parent_region_id, name, region_level, external_code;

-- name: GetRegionByID :one
SELECT id, parent_region_id, name, region_level, external_code
FROM regions
WHERE id = $1
LIMIT 1;

-- name: GetRegionByLevelAndName :one
SELECT id, parent_region_id, name, region_level, external_code
FROM regions
WHERE region_level = $1 AND name = $2
LIMIT 1;

-- name: ListRegions :many
SELECT id, parent_region_id, name, region_level, external_code
FROM regions
WHERE (sqlc.arg('region_level')::text = '' OR region_level = sqlc.arg('region_level')::text)
  AND (sqlc.arg('search')::text = '' OR LOWER(name) LIKE '%' || LOWER(sqlc.arg('search')::text) || '%')
ORDER BY CASE region_level WHEN 'provinsi' THEN 0 ELSE 1 END, name ASC;
