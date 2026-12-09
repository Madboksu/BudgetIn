-- name: AddFavorite :one
INSERT INTO user_favorite_recipes (user_id, recipe_id, saved_servings)
VALUES ($1, $2, $3)
ON CONFLICT (user_id, recipe_id) DO UPDATE SET
    saved_servings = EXCLUDED.saved_servings
RETURNING user_id, recipe_id, saved_servings, created_at;

-- name: UpdateFavoriteServings :one
UPDATE user_favorite_recipes
SET saved_servings = $3
WHERE user_id = $1 AND recipe_id = $2
RETURNING user_id, recipe_id, saved_servings, created_at;

-- name: RemoveFavorite :exec
DELETE FROM user_favorite_recipes
WHERE user_id = $1 AND recipe_id = $2;

-- name: ListFavoritesByUser :many
SELECT user_id, recipe_id, saved_servings, created_at
FROM user_favorite_recipes
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: IsFavorite :one
SELECT EXISTS (
    SELECT 1
    FROM user_favorite_recipes
    WHERE user_id = $1 AND recipe_id = $2
) AS exists;
