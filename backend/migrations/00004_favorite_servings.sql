-- +goose Up
ALTER TABLE user_favorite_recipes
    ADD COLUMN IF NOT EXISTS saved_servings INT NOT NULL DEFAULT 2;

-- +goose Down
ALTER TABLE user_favorite_recipes
    DROP COLUMN IF EXISTS saved_servings;
