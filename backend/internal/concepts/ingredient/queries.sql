-- name: UpsertIngredientByExternalCode :one
INSERT INTO ingredients (name, category, base_unit, external_code)
VALUES ($1, $2, $3, $4)
ON CONFLICT (external_code) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    base_unit = EXCLUDED.base_unit,
    updated_at = NOW()
RETURNING id, name, category, base_unit, created_at, updated_at, external_code;

-- name: GetIngredientByID :one
SELECT id, name, category, base_unit, created_at, updated_at, external_code
FROM ingredients
WHERE id = $1
LIMIT 1;

-- name: GetIngredientByExternalCode :one
SELECT id, name, category, base_unit, created_at, updated_at, external_code
FROM ingredients
WHERE external_code = $1
LIMIT 1;

-- name: ListIngredients :many
SELECT id, name, category, base_unit, created_at, updated_at, external_code
FROM ingredients
WHERE (sqlc.arg('search')::text = '' OR LOWER(name) LIKE '%' || LOWER(sqlc.arg('search')::text) || '%')
  AND (sqlc.arg('category')::text = '' OR LOWER(COALESCE(category, '')) = LOWER(sqlc.arg('category')::text))
ORDER BY name ASC;
