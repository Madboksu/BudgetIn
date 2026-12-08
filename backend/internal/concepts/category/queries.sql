-- name: UpsertCategory :one
INSERT INTO recipe_categories (name, description)
VALUES ($1, $2)
ON CONFLICT (name) DO UPDATE SET
    description = COALESCE(EXCLUDED.description, recipe_categories.description)
RETURNING id, name, description;

-- name: ListCategories :many
SELECT id, name, description
FROM recipe_categories
ORDER BY name ASC;

-- name: AssignRecipeCategory :exec
INSERT INTO recipe_category_mapping (recipe_id, category_id)
VALUES ($1, $2)
ON CONFLICT (recipe_id, category_id) DO NOTHING;

-- name: ListAllRecipeCategoryMappings :many
SELECT recipe_id, category_id
FROM recipe_category_mapping;

-- name: ListCategoryIDsByRecipeID :many
SELECT category_id
FROM recipe_category_mapping
WHERE recipe_id = $1;
