-- +goose Up
-- Standarisasi satuan bahan pangan & resep secara serentak di Neon PostgreSQL.
-- Prinsip:
--   1. Canonical Pricing Units (harga pasar): kg, l, g, ml, buah, butir, ikat, papan, bungkus
--   2. Canonical Culinary Units (resep): kg, g, ml, l, buah, butir, siung, ruas, batang,
--      lembar, ikat, potong, ekor, papan, bungkus, sdm, sdt, gelas, secukupnya
--   3. Konsistensi per bahan: rempah rimpang (laos/lengkuas, jahe, kunyit, kencur) wajib
--      menggunakan satuan 'ruas' (tidak campur gram/cm/potong), daun aromatik 'lembar', serai 'batang'.

-- 1. Master table satuan kanonik + faktor konversi default ke kg/l
CREATE TABLE IF NOT EXISTS unit_standards (
    code VARCHAR(30) PRIMARY KEY,
    dimension VARCHAR(20) NOT NULL CHECK (dimension IN ('mass', 'volume', 'count', 'culinary', 'taste')),
    display_label_id VARCHAR(50) NOT NULL,
    display_label_en VARCHAR(50) NOT NULL,
    default_to_kg_factor DECIMAL(12, 6) NOT NULL CHECK (default_to_kg_factor >= 0),
    notes TEXT
);

INSERT INTO unit_standards (code, dimension, display_label_id, display_label_en, default_to_kg_factor, notes) VALUES
    ('kg',          'mass',     'kg',          'kg',               1.000000, 'Satuan berat utama pasar (1000 g)'),
    ('g',           'mass',     'g',           'g',                0.001000, 'Satuan berat kecil (gram)'),
    ('l',           'volume',   'l',           'L',                1.000000, 'Satuan volume utama cairan (1000 ml)'),
    ('ml',          'volume',   'ml',          'ml',               0.001000, 'Satuan volume kecil (mililiter)'),
    ('buah',        'count',    'buah',        'pcs',              0.050000, 'Satuan hitungan sayur/buah/cabai/tomat/tahu'),
    ('butir',       'count',    'butir',       'pcs',              0.060000, 'Satuan telur atau kemiri'),
    ('siung',       'count',    'siung',       'clove',            0.005000, 'Satuan bawang putih & bawang merah'),
    ('ruas',        'culinary', 'ruas jari',   'thumb-sized',      0.015000, 'Satuan seragam rimpang: laos/lengkuas, jahe, kunyit, kencur'),
    ('batang',      'culinary', 'batang',      'stalk',            0.015000, 'Satuan serai, daun bawang, seledri'),
    ('lembar',      'culinary', 'lembar',      'leaf',             0.002000, 'Satuan daun salam, daun jeruk, daun pandan'),
    ('ikat',        'count',    'ikat',        'bunch',            0.200000, 'Satuan sayuran berdaun (bayam, kangkung, sawi)'),
    ('potong',      'culinary', 'potong',      'piece',            0.080000, 'Satuan potongan daging/ayam/tempe/tahu'),
    ('ekor',        'count',    'ekor',        'whole',            0.500000, 'Satuan ayam/ikan/udang utuh'),
    ('papan',       'count',    'papan',       'block',            0.250000, 'Satuan tempe papan'),
    ('bungkus',     'count',    'bungkus',     'pack',             0.100000, 'Satuan kemasan/sachet/kotak'),
    ('sdm',         'culinary', 'sdm',         'tbsp',             0.015000, 'Sendok makan (~15 ml / 15 g)'),
    ('sdt',         'culinary', 'sdt',         'tsp',              0.005000, 'Sendok teh (~5 ml / 5 g)'),
    ('gelas',       'culinary', 'gelas',       'cup',              0.200000, 'Gelas belimbing (~200 ml)'),
    ('secukupnya',  'taste',    'secukupnya',  'to taste',         0.015000, 'Takaran bumbu dasar sesuai selera (garam, lada, kaldu)')
ON CONFLICT (code) DO UPDATE SET
    dimension = EXCLUDED.dimension,
    display_label_id = EXCLUDED.display_label_id,
    display_label_en = EXCLUDED.display_label_en,
    default_to_kg_factor = EXCLUDED.default_to_kg_factor,
    notes = EXCLUDED.notes;

-- 2. Fungsi normalisasi satuan agar serentak untuk seluruh tabel & data baru
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION normalize_ingredient_unit(raw_unit TEXT, ingredient_name TEXT DEFAULT '')
RETURNS VARCHAR(30)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    u TEXT := LOWER(TRIM(COALESCE(raw_unit, '')));
    n TEXT := LOWER(TRIM(COALESCE(ingredient_name, '')));
BEGIN
    -- Normalisasi alias umum ke kode kanonik
    u := CASE u
        WHEN 'kg' THEN 'kg'
        WHEN 'kilogram' THEN 'kg'
        WHEN 'kilo' THEN 'kg'
        WHEN 'g' THEN 'g'
        WHEN 'gr' THEN 'g'
        WHEN 'gram' THEN 'g'
        WHEN 'ons' THEN 'g'
        WHEN 'l' THEN 'l'
        WHEN 'lt' THEN 'l'
        WHEN 'ltr' THEN 'l'
        WHEN 'liter' THEN 'l'
        WHEN 'ml' THEN 'ml'
        WHEN 'mililiter' THEN 'ml'
        WHEN 'cc' THEN 'ml'
        WHEN 'buah' THEN 'buah'
        WHEN 'bh' THEN 'buah'
        WHEN 'biji' THEN 'buah'
        WHEN 'bj' THEN 'buah'
        WHEN 'pcs' THEN 'buah'
        WHEN 'butir' THEN 'butir'
        WHEN 'btr' THEN 'butir'
        WHEN 'siung' THEN 'siung'
        WHEN 'ruas' THEN 'ruas'
        WHEN 'ruas jari' THEN 'ruas'
        WHEN 'jari' THEN 'ruas'
        WHEN 'cm' THEN 'ruas'
        WHEN 'batang' THEN 'batang'
        WHEN 'btg' THEN 'batang'
        WHEN 'tangkai' THEN 'batang'
        WHEN 'lembar' THEN 'lembar'
        WHEN 'lbr' THEN 'lembar'
        WHEN 'lmbr' THEN 'lembar'
        WHEN 'ikat' THEN 'ikat'
        WHEN 'ikt' THEN 'ikat'
        WHEN 'potong' THEN 'potong'
        WHEN 'ptg' THEN 'potong'
        WHEN 'pot' THEN 'potong'
        WHEN 'ekor' THEN 'ekor'
        WHEN 'ekr' THEN 'ekor'
        WHEN 'papan' THEN 'papan'
        WHEN 'bungkus' THEN 'bungkus'
        WHEN 'bks' THEN 'bungkus'
        WHEN 'sachet' THEN 'bungkus'
        WHEN 'sct' THEN 'bungkus'
        WHEN 'kotak' THEN 'bungkus'
        WHEN 'pack' THEN 'bungkus'
        WHEN 'pak' THEN 'bungkus'
        WHEN 'sdm' THEN 'sdm'
        WHEN 'sendok' THEN 'sdm'
        WHEN 'sendok makan' THEN 'sdm'
        WHEN 'sdt' THEN 'sdt'
        WHEN 'sendok teh' THEN 'sdt'
        WHEN 'gelas' THEN 'gelas'
        WHEN 'cup' THEN 'gelas'
        WHEN 'secukupnya' THEN 'secukupnya'
        WHEN 'secukupnyaa' THEN 'secukupnya'
        WHEN 'seperlunya' THEN 'secukupnya'
        WHEN 'sesuai selera' THEN 'secukupnya'
        WHEN 'sesuai' THEN 'secukupnya'
        WHEN 'sck' THEN 'secukupnya'
        ELSE ''
    END;

    -- Penegakan satuan seragam per kelompok bahan kuliner (jika ingredient_name diberikan)
    IF n <> '' THEN
        -- Rempah rimpang (laos/lengkuas, jahe, kunyit, kencur, temulawak) tidak boleh campur gram/cm/potong -> wajib 'ruas'
        IF (n ~ '(lengkuas|laos|jahe|kunyit|kencur|temulawak)') AND NOT (n ~ '(bubuk|daun)') THEN
            IF u IN ('', 'g', 'buah', 'potong', 'ruas') THEN
                RETURN 'ruas';
            END IF;
        END IF;

        -- Daun aromatik wajib 'lembar'
        IF n ~ '(daun salam|daun jeruk|daun pandan|daun kunyit)' THEN
            IF u IN ('', 'buah', 'potong', 'lembar') THEN
                RETURN 'lembar';
            END IF;
        END IF;

        -- Serai/sereh wajib 'batang'
        IF n ~ '(serai|sereh)' THEN
            IF u IN ('', 'buah', 'potong', 'batang') THEN
                RETURN 'batang';
            END IF;
        END IF;
    END IF;

    IF u = '' THEN
        RETURN 'secukupnya';
    END IF;

    RETURN u;
END;
$$;
-- +goose StatementEnd

-- 3. Normalisasi data existing di ingredients, price_observations, dan recipe_ingredients
-- Konversi kuantitas 'ons' -> 'g' (x100) terlebih dahulu sebelum ganti kode unit
UPDATE recipe_ingredients
SET quantity = quantity * 100,
    unit = 'g'
WHERE LOWER(TRIM(unit)) = 'ons';

-- Konversi rimpang (laos/jahe/kunyit/kencur) yang sebelumnya ditulis dalam gram/cm menjadi satuan 'ruas'
-- Asumsi 1 ruas jari ~= 15 gram (atau 2 cm ~= 1 ruas)
UPDATE recipe_ingredients
SET quantity = CASE
        WHEN LOWER(TRIM(unit)) IN ('g', 'gr', 'gram') THEN GREATEST(0.5, ROUND((quantity / 15.0)::numeric, 1))
        WHEN LOWER(TRIM(unit)) = 'cm' THEN GREATEST(0.5, ROUND((quantity / 2.0)::numeric, 1))
        ELSE GREATEST(quantity, 1)
    END,
    unit = 'ruas'
WHERE LOWER(COALESCE(raw_ingredient_name, '')) ~ '(lengkuas|laos|jahe|kunyit|kencur|temulawak)'
  AND NOT (LOWER(COALESCE(raw_ingredient_name, '')) ~ '(bubuk|daun)')
  AND LOWER(TRIM(unit)) IN ('g', 'gr', 'gram', 'cm', 'ruas jari', 'jari', 'potong', 'buah');

UPDATE ingredients
SET base_unit = CASE
    WHEN TRIM(COALESCE(base_unit, '')) = '' THEN 'kg'
    ELSE normalize_ingredient_unit(base_unit, '')
END;

UPDATE price_observations
SET price_unit = CASE
        WHEN TRIM(COALESCE(price_unit, '')) = '' THEN 'kg'
        ELSE normalize_ingredient_unit(price_unit, '')
    END,
    price_quantity = CASE WHEN price_quantity <= 0 THEN 1 ELSE price_quantity END;

UPDATE recipe_ingredients
SET unit = normalize_ingredient_unit(unit, raw_ingredient_name),
    quantity = CASE WHEN quantity <= 0 THEN 1 ELSE quantity END;

-- 4. Terapkan NOT NULL, CHECK, dan FOREIGN KEY ke unit_standards
ALTER TABLE ingredients
    ALTER COLUMN base_unit SET DEFAULT 'kg',
    ALTER COLUMN base_unit SET NOT NULL;

ALTER TABLE ingredients
    DROP CONSTRAINT IF EXISTS fk_ingredients_base_unit,
    ADD CONSTRAINT fk_ingredients_base_unit
        FOREIGN KEY (base_unit) REFERENCES unit_standards(code);

ALTER TABLE price_observations
    DROP CONSTRAINT IF EXISTS fk_price_observations_price_unit,
    ADD CONSTRAINT fk_price_observations_price_unit
        FOREIGN KEY (price_unit) REFERENCES unit_standards(code),
    DROP CONSTRAINT IF EXISTS chk_price_observations_positive_qty,
    ADD CONSTRAINT chk_price_observations_positive_qty
        CHECK (price_quantity > 0);

ALTER TABLE recipe_ingredients
    DROP CONSTRAINT IF EXISTS fk_recipe_ingredients_unit,
    ADD CONSTRAINT fk_recipe_ingredients_unit
        FOREIGN KEY (unit) REFERENCES unit_standards(code),
    DROP CONSTRAINT IF EXISTS chk_recipe_ingredients_positive_qty,
    ADD CONSTRAINT chk_recipe_ingredients_positive_qty
        CHECK (quantity > 0);

-- 5. Trigger otomatis untuk menormalisasi satuan pada INSERT/UPDATE agar tidak ada data campur-aduk lagi
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION trg_normalize_ingredients_unit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.base_unit := CASE
        WHEN TRIM(COALESCE(NEW.base_unit, '')) = '' THEN 'kg'
        ELSE normalize_ingredient_unit(NEW.base_unit, '')
    END;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION trg_normalize_price_observations_unit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.price_unit := CASE
        WHEN TRIM(COALESCE(NEW.price_unit, '')) = '' THEN 'kg'
        ELSE normalize_ingredient_unit(NEW.price_unit, '')
    END;
    IF NEW.price_quantity <= 0 THEN
        NEW.price_quantity := 1;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION trg_normalize_recipe_ingredients_unit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF LOWER(TRIM(COALESCE(NEW.unit, ''))) = 'ons' THEN
        NEW.quantity := NEW.quantity * 100;
        NEW.unit := 'g';
    END IF;
    NEW.unit := normalize_ingredient_unit(NEW.unit, NEW.raw_ingredient_name);
    IF NEW.quantity <= 0 THEN
        NEW.quantity := 1;
    END IF;
    RETURN NEW;
END;
$$;
-- +goose StatementEnd

DROP TRIGGER IF EXISTS before_write_ingredients_unit ON ingredients;
CREATE TRIGGER before_write_ingredients_unit
    BEFORE INSERT OR UPDATE OF base_unit ON ingredients
    FOR EACH ROW EXECUTE FUNCTION trg_normalize_ingredients_unit();

DROP TRIGGER IF EXISTS before_write_price_observations_unit ON price_observations;
CREATE TRIGGER before_write_price_observations_unit
    BEFORE INSERT OR UPDATE OF price_unit, price_quantity ON price_observations
    FOR EACH ROW EXECUTE FUNCTION trg_normalize_price_observations_unit();

DROP TRIGGER IF EXISTS before_write_recipe_ingredients_unit ON recipe_ingredients;
CREATE TRIGGER before_write_recipe_ingredients_unit
    BEFORE INSERT OR UPDATE OF unit, quantity, raw_ingredient_name ON recipe_ingredients
    FOR EACH ROW EXECUTE FUNCTION trg_normalize_recipe_ingredients_unit();

-- +goose Down
DROP TRIGGER IF EXISTS before_write_recipe_ingredients_unit ON recipe_ingredients;
DROP TRIGGER IF EXISTS before_write_price_observations_unit ON price_observations;
DROP TRIGGER IF EXISTS before_write_ingredients_unit ON ingredients;

DROP FUNCTION IF EXISTS trg_normalize_recipe_ingredients_unit();
DROP FUNCTION IF EXISTS trg_normalize_price_observations_unit();
DROP FUNCTION IF EXISTS trg_normalize_ingredients_unit();

ALTER TABLE recipe_ingredients
    DROP CONSTRAINT IF EXISTS chk_recipe_ingredients_positive_qty,
    DROP CONSTRAINT IF EXISTS fk_recipe_ingredients_unit;

ALTER TABLE price_observations
    DROP CONSTRAINT IF EXISTS chk_price_observations_positive_qty,
    DROP CONSTRAINT IF EXISTS fk_price_observations_price_unit;

ALTER TABLE ingredients
    DROP CONSTRAINT IF EXISTS fk_ingredients_base_unit,
    ALTER COLUMN base_unit DROP NOT NULL,
    ALTER COLUMN base_unit DROP DEFAULT;

DROP FUNCTION IF EXISTS normalize_ingredient_unit(TEXT, TEXT);
DROP TABLE IF EXISTS unit_standards;
