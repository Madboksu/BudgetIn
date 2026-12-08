-- name: UpsertDataSource :one
INSERT INTO data_sources (name, source_type, description, source_url)
VALUES ($1, $2, $3, $4)
ON CONFLICT (name) DO UPDATE SET
    source_type = EXCLUDED.source_type,
    description = EXCLUDED.description,
    source_url = EXCLUDED.source_url
RETURNING id, name, source_type, description, source_url, created_at;

-- name: GetDataSourceByID :one
SELECT id, name, source_type, description, source_url, created_at
FROM data_sources
WHERE id = $1
LIMIT 1;

-- name: GetDataSourceByName :one
SELECT id, name, source_type, description, source_url, created_at
FROM data_sources
WHERE name = $1
LIMIT 1;

-- name: ListDataSources :many
SELECT id, name, source_type, description, source_url, created_at
FROM data_sources
ORDER BY name ASC;
