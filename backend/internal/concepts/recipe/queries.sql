-- name: UpsertRecipeByExternalID :one
INSERT INTO recipes (
    external_recipe_id,
    name,
    description,
    meal_type,
    base_servings,
    image_url,
    cook_time_minutes,
    steps
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
ON CONFLICT (external_recipe_id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    meal_type = EXCLUDED.meal_type,
    base_servings = EXCLUDED.base_servings,
    image_url = EXCLUDED.image_url,
    cook_time_minutes = EXCLUDED.cook_time_minutes,
    steps = EXCLUDED.steps,
    updated_at = NOW()
RETURNING id, external_recipe_id, name, description, meal_type, base_servings, image_url, created_at, updated_at, cook_time_minutes, steps;

-- name: GetRecipeByID :one
SELECT id, external_recipe_id, name, description, meal_type, base_servings, image_url, created_at, updated_at, cook_time_minutes, steps
FROM recipes
WHERE id = $1
LIMIT 1;

-- name: ListRecipes :many
SELECT id, external_recipe_id, name, description, meal_type, base_servings, image_url, created_at, updated_at, cook_time_minutes, steps
FROM recipes
WHERE (sqlc.arg('search')::text = '' OR LOWER(name) LIKE '%' || LOWER(sqlc.arg('search')::text) || '%')
  AND (sqlc.arg('meal_type')::text = '' OR LOWER(COALESCE(meal_type, '')) = LOWER(sqlc.arg('meal_type')::text))
ORDER BY name ASC;

-- name: DeleteRecipeIngredientsByRecipeID :exec
DELETE FROM recipe_ingredients
WHERE recipe_id = $1;

-- name: InsertRecipeIngredient :one
INSERT INTO recipe_ingredients (
    recipe_id,
    ingredient_id,
    raw_ingredient_name,
    quantity,
    unit,
    match_status
)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, recipe_id, ingredient_id, raw_ingredient_name, quantity, unit, match_status;

-- name: ListRecipeIngredientsByRecipeID :many
SELECT id, recipe_id, ingredient_id, raw_ingredient_name, quantity, unit, match_status
FROM recipe_ingredients
WHERE recipe_id = $1
ORDER BY id ASC;

-- name: ListAllRecipeIngredients :many
SELECT id, recipe_id, ingredient_id, raw_ingredient_name, quantity, unit, match_status
FROM recipe_ingredients
ORDER BY recipe_id, id ASC;
