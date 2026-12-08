-- name: AddFavorite :one
INSERT INTO user_favorite_recipes (user_id, recipe_id)
VALUES ($1, $2)
ON CONFLICT (user_id, recipe_id) DO UPDATE SET
    user_id = EXCLUDED.user_id
RETURNING user_id, recipe_id, created_at;

-- name: RemoveFavorite :exec
DELETE FROM user_favorite_recipes
WHERE user_id = $1 AND recipe_id = $2;

-- name: ListFavoritesByUser :many
SELECT user_id, recipe_id, created_at
FROM user_favorite_recipes
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: IsFavorite :one
SELECT EXISTS (
    SELECT 1
    FROM user_favorite_recipes
    WHERE user_id = $1 AND recipe_id = $2
) AS exists;
