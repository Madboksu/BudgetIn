# Dokumentasi Backend: Database Ingredient & Sinkronisasi Harga Pangan (Jawa Timur)

Dokumen ini menjelaskan arsitektur, skema database, mekanisme sinkronisasi harga pangan dari `budgetin-price-engine`, serta cara menjalankan dan menggunakan API-nya di tim **BudgetIn**.

---

## 1. Gambaran Umum & Alur Data

BudgetIn memisahkan jalur **pengambilan data harga dari sumber eksternal (Sync Flow)** dan jalur **penyajian data ke pengguna (Read Flow)**:

```text
[PIHPS Bank Indonesia]
  (bi.go.id/hargapangan)
           │  scrape harian 07:30 WIB
           ▼
[budgetin-price-engine]
  (https://harga-pangan.fly.dev)
           │  Sync Flow: cmd/seed atau POST /api/v1/prices/sync
           ▼
[Backend Go (BudgetIn)] ──► [Neon PostgreSQL]
                                    │
                                    ▼  Read Flow: GET /api/v1/prices/latest
                            [Frontend Next.js]
```

- **Fokus wilayah saat ini:** Provinsi **Jawa Timur** (`DefaultTargetProvince = "Jawa Timur"`), mencakup level `provinsi` dan seluruh `kabupaten_kota` di Jawa Timur.
- **Kemandirian tim:** Anggota tim **tidak perlu** menjalankan atau men-deploy `budgetin-price-engine` secara lokal. Cukup jalankan backend Go dan arahkan `PRICE_ENGINE_URL` ke `https://harga-pangan.fly.dev`.

---

## 2. Desain Database (Neon PostgreSQL)

Skema didefinisikan pada:
- [backend/migrations/00001_init_schema.sql](../backend/migrations/00001_init_schema.sql) (tabel awal)
- [backend/migrations/00002_price_sync_constraints.sql](../backend/migrations/00002_price_sync_constraints.sql) (kolom `external_code`, unique constraints, & indexes untuk upsert idempoten)

Harga tidak disimpan langsung di tabel `ingredients` karena satu bahan pangan memiliki harga yang berbeda-beda tergantung **wilayah**, **tanggal observasi**, dan **sumber data**.

### Tabel Terkait

| Tabel | Peran | Kolom & Constraint Penting |
| :--- | :--- | :--- |
| `ingredients` | Master data bahan pangan | `id` (UUID PK), `name`, `category`, `base_unit`, `external_code` (UNIQUE, nullable — mis. `com_1` untuk komoditas PIHPS; kosong untuk bahan non-PIHPS seperti garam/kecap) |
| `regions` | Hierarki wilayah | `id` (UUID PK), `parent_region_id` (self-FK ke provinsi induk), `name`, `region_level` (`provinsi` \| `kabupaten_kota`), UNIQUE `(region_level, name)` |
| `data_sources` | Atribusi sumber data | `id` (UUID PK), `name` (UNIQUE, mis. `"PIHPS Bank Indonesia"`), `source_type`, `description`, `source_url` |
| `price_observations` | Catatan harga per tanggal & wilayah | `id` (UUID PK), `ingredient_id`, `region_id`, `source_id`, `external_record_id`, `price` (`DECIMAL(15,2)`), `price_quantity` (`DECIMAL(12,3)`), `price_unit`, `observed_at`, `fetched_at`, UNIQUE `(ingredient_id, region_id, source_id, observed_at)` |

### Contoh Query Cek Data di Neon SQL Editor

Untuk membandingkan harga komoditas di Jawa Timur vs Kota Surabaya:

```sql
SELECT
    i.external_code,
    i.name AS komoditas,
    r.region_level,
    r.name AS wilayah,
    po.price AS harga,
    po.price_unit AS satuan,
    po.observed_at::date AS tanggal
FROM price_observations po
JOIN ingredients i ON po.ingredient_id = i.id
JOIN regions r ON po.region_id = r.id
WHERE r.name IN ('Jawa Timur', 'Kota Surabaya')
ORDER BY i.name, r.region_level, r.name;
```

---

## 3. Struktur Kode Backend (`backend/`)

Mengikuti arsitektur **Concept + Sync** (diatur dengan `depguard` di [backend/.golangci.yml](../backend/.golangci.yml) agar antar-concept tidak saling import):

- **`internal/concepts/`** (masing-masing punya `queries.sql`, hasil generate `sqlc` di `db/`, dan `service.go`):
  - `ingredient/` — CRUD & `UpsertByExternalCode`
  - `region/` — `Upsert`, `GetByID`, `GetByLevelAndName`, `List`
  - `datasource/` — `Upsert`, `GetByName`, `List`
  - `priceobservation/` — `Upsert`, `ListLatest` (`DISTINCT ON (ingredient_id, region_id)`), `ListHistory`, `GetLatestTimestamps`
- **`internal/syncs/`**:
  - `price_engine_client.go` — HTTP client ke `PRICE_ENGINE_URL` (`GET /komoditas`, `GET /wilayah?provinsi=...`, `GET /harga/terbaru?provinsi=...`)
  - `price_sync.go` — Orkestrator `SyncProvinceSnapshot`, `ListLatestPrices`, dan `GetPriceHistory`
- **`internal/api/`**:
  - `ingredient_handler.go` — Handler `/api/v1/ingredients`
  - `price_handler.go` — Handler `/api/v1/regions` dan `/api/v1/prices/*`
  - `router.go` — Routing `chi` + middleware auth/role JWT cookie
- **`cmd/seed/main.go`** — CLI untuk menjalankan sinkronisasi harga awal/manual ke Neon.

---

## 4. Cara Menjalankan (Setup Tim)

### A. Konfigurasi `.env`
Salin [backend/.env.example](../backend/.env.example) menjadi `backend/.env` dan isi kredensial Neon:

```env
DATABASE_URL="postgresql://user:password@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
JWT_SECRET="ganti_dengan_kunci_rahasia_minimal_32_karakter_acak"
PORT=8080
PRICE_ENGINE_URL="https://harga-pangan.fly.dev"
```

### B. Menjalankan Database Migration (PowerShell, dari folder `backend/`)
```powershell
$dbUrl = ((Get-Content .env | Select-String '^DATABASE_URL=').Line -replace '^DATABASE_URL=', '').Trim('"')

# Cek status migration
go run github.com/pressly/goose/v3/cmd/goose@latest -dir migrations postgres $dbUrl status

# Apply migration terbaru
go run github.com/pressly/goose/v3/cmd/goose@latest -dir migrations postgres $dbUrl up
```

### C. Sinkronisasi Harga Pangan Jawa Timur
```powershell
# Default: provinsi "Jawa Timur" dari PRICE_ENGINE_URL
go run ./cmd/seed

# Atau dengan flag opsional:
go run ./cmd/seed -province "Jawa Timur" -price-engine-url "https://harga-pangan.fly.dev"
```
Proses ini bersifat **idempoten** (aman dijalankan berulang kali tanpa membuat data ganda).

### D. Menjalankan Server API & Unit Test
```powershell
# Jalankan REST API server (default port 8080)
go run ./cmd/api

# Jalankan verifikasi & unit test
go vet ./...
go test -v ./...
```

### E. Regenerate `sqlc` (jika mengubah `queries.sql` atau `migrations/`)
```powershell
go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.31.1 generate
```

---

## 5. Daftar Endpoint REST API

Semua endpoint berada di bawah prefix `/api/v1`.

### Bahan Pangan (`ingredients`)
| Method & Path | Akses | Keterangan |
| :--- | :--- | :--- |
| `GET /api/v1/ingredients?search=&category=` | Publik | Daftar bahan pangan (mendukung pencarian nama & filter kategori) |
| `GET /api/v1/ingredients/{id}` | Publik | Detail satu bahan pangan berdasarkan UUID |
| `POST /api/v1/ingredients` | `admin`, `contributor` | Tambah bahan pangan baru (`name` wajib; `category`, `base_unit`, `external_code` opsional) |
| `PUT /api/v1/ingredients/{id}` | `admin`, `contributor` | Update bahan pangan |
| `DELETE /api/v1/ingredients/{id}` | `admin` | Hapus bahan pangan |

### Wilayah & Harga Pangan (`regions` & `prices`)
| Method & Path | Akses | Keterangan |
| :--- | :--- | :--- |
| `GET /api/v1/regions?level=&search=` | Publik | Daftar wilayah Jawa Timur (`level`: `provinsi` atau `kabupaten_kota`) untuk filter dropdown frontend |
| `GET /api/v1/prices/latest` | Publik | Snapshot harga terbaru per bahan & wilayah. Query opsional: `region_id`, `region`, `ingredient_id`, `search`, `category` |
| `GET /api/v1/prices/history` | Publik | Riwayat harga harian. Query wajib: `ingredient_id`, `region_id`; opsional: `days` (`1`–`90`, default `30`) |
| `POST /api/v1/prices/sync` | `admin` | Trigger sinkronisasi harga dari `PRICE_ENGINE_URL` ke Neon. Body opsional: `{"province":"Jawa Timur"}` |

> **Catatan Atribusi UI:** Respons `/api/v1/prices/latest` dan `/api/v1/prices/history` selalu menyertakan field `sumber`, `tanggal_update`, dan `disclaimer`. Pastikan tim Frontend/Design tetap menampilkan atribusi sumber (**PIHPS Bank Indonesia**) pada halaman harga bahan pangan.
