-- +goose Up
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Auth
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 2. Concept: Ingredient
CREATE TABLE ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100),
    base_unit VARCHAR(30),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 3. Concept: Recipe
CREATE TABLE recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_recipe_id VARCHAR(100),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    meal_type VARCHAR(50),
    base_servings INT NOT NULL DEFAULT 1,
    image_url TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE recipe_ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    ingredient_id UUID, -- reference by ID ke concept ingredient
    raw_ingredient_name VARCHAR(150),
    quantity DECIMAL(12,3) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    match_status VARCHAR(30)
);

-- 4. Concept: Category
CREATE TABLE recipe_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE recipe_category_mapping (
    recipe_id UUID NOT NULL, -- reference by ID ke concept recipe
    category_id UUID NOT NULL REFERENCES recipe_categories(id) ON DELETE CASCADE,
    PRIMARY KEY (recipe_id, category_id)
);

-- 5. Concept: Favorite
CREATE TABLE user_favorite_recipes (
    user_id UUID NOT NULL,   -- reference by ID ke auth/users
    recipe_id UUID NOT NULL, -- reference by ID ke concept recipe
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, recipe_id)
);

-- 6. Concept: Region
CREATE TABLE regions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_region_id UUID REFERENCES regions(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    region_level VARCHAR(50),
    external_code VARCHAR(50)
);

-- 7. Concept: DataSource
CREATE TABLE data_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    source_type VARCHAR(50),
    description TEXT,
    source_url TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 8. Concept: PriceObservation
CREATE TABLE price_observations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ingredient_id UUID NOT NULL, -- reference by ID ke concept ingredient
    region_id UUID NOT NULL,     -- reference by ID ke concept region
    source_id UUID NOT NULL,     -- reference by ID ke concept data_source
    external_record_id VARCHAR(100),
    price DECIMAL(15,2) NOT NULL,
    price_quantity DECIMAL(12,3) NOT NULL,
    price_unit VARCHAR(30) NOT NULL,
    observed_at TIMESTAMP NOT NULL,
    fetched_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- +goose Down
DROP TABLE IF EXISTS price_observations;
DROP TABLE IF EXISTS data_sources;
DROP TABLE IF EXISTS regions;
DROP TABLE IF EXISTS user_favorite_recipes;
DROP TABLE IF EXISTS recipe_category_mapping;
DROP TABLE IF EXISTS recipe_categories;
DROP TABLE IF EXISTS recipe_ingredients;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS ingredients;
DROP TABLE IF EXISTS users;