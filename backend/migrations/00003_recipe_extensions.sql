-- +goose Up
-- 1. Recipes: tambah cook_time_minutes & steps + unique external_recipe_id agar import CSV idempoten
ALTER TABLE recipes
    ADD COLUMN IF NOT EXISTS cook_time_minutes INT NOT NULL DEFAULT 30,
    ADD COLUMN IF NOT EXISTS steps TEXT;

ALTER TABLE recipes
    ADD CONSTRAINT uq_recipes_external_recipe_id UNIQUE (external_recipe_id);

CREATE INDEX IF NOT EXISTS idx_recipes_name ON recipes (LOWER(name));

-- 2. Recipe Ingredients: index untuk kalkulasi estimasi harga resep
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON recipe_ingredients (recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ingredient_id ON recipe_ingredients (ingredient_id);

-- 3. Recipe Categories: unik per nama kategori
ALTER TABLE recipe_categories
    ADD CONSTRAINT uq_recipe_categories_name UNIQUE (name);

-- +goose Down
ALTER TABLE recipe_categories DROP CONSTRAINT IF EXISTS uq_recipe_categories_name;

DROP INDEX IF EXISTS idx_recipe_ingredients_ingredient_id;
DROP INDEX IF EXISTS idx_recipe_ingredients_recipe_id;

DROP INDEX IF EXISTS idx_recipes_name;
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS uq_recipes_external_recipe_id;
ALTER TABLE recipes DROP COLUMN IF EXISTS steps;
ALTER TABLE recipes DROP COLUMN IF EXISTS cook_time_minutes;
