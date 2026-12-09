# BudgetIn — Dokumentasi Proyek Lengkap

> Dihasilkan dari review langsung isi repositori `~/BudgetIn` (per 2026-12-09). Skill "ponytail" tidak ditemukan di sistem, jadi dokumen ini disusun manual.

## 1. Ringkasan

**BudgetIn** adalah aplikasi web untuk merencanakan anggaran masak/belanja pangan berdasarkan **harga pangan riil** (fokus **Jawa Timur**). Proyek kelompok mata kuliah *Design Course & Advanced Web Programming*.

Fitur inti:
- Registrasi/login (JWT di cookie HttpOnly).
- Katalog harga bahan pangan terbaru + riwayat harga per wilayah (data PIHPS Bank Indonesia).
- Rekomendasi resep sesuai budget, dengan estimasi biaya per porsi dan wilayah.
- Landing page, halaman harga bahan, syarat & ketentuan.

Tim (dari README): M. Haekal Ramatullah (Project Lead), Yohannes Marcel Lalopua (Backend Lead), Metthew Florentino A.H. (Design Lead), Carolus Bramantyo S.M. (Frontend Lead). NIM masih placeholder.

## 2. Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| Frontend | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 4, Zod 4 |
| Backend | Go, `chi` router, `pgx/v5`, `sqlc`, `goose`, JWT (`golang-jwt/v5`), `bcrypt`, `godotenv` |
| Database | PostgreSQL di **Neon** |
| Data eksternal | `budgetin-price-engine` (`https://harga-pangan.fly.dev`) yang men-scrape PIHPS BI |
| Kualitas | `go test`, `golangci-lint` (aturan `depguard`), rencana Playwright & GitHub Actions |

## 3. Struktur Folder

```text
BudgetIn/
├── backend/
│   ├── cmd/
│   │   ├── api/             # HTTP server (port default 8080)
│   │   ├── seed/            # Sinkronisasi harga awal/manual
│   │   └── import-recipes/  # Import resep dari CSV
│   ├── internal/
│   │   ├── api/             # Router, handler, CORS, middleware auth/role, test
│   │   ├── auth/            # Service auth (register/login/JWT) + sqlc
│   │   ├── concepts/        # ingredient, region, datasource, priceobservation, recipe, category
│   │   └── syncs/           # Orkestrasi antar-concept (price sync, recipe budget, parser)
│   ├── migrations/          # 00001 init, 00002 price sync, 00003 recipe extensions
│   ├── sqlc.yaml, .golangci.yml, .env.example
├── frontend/
│   ├── public/images/       # SVG landing (bahan, hidangan, resep)
│   └── src/
│       ├── app/             # (main): /, /ingredient-prices, /terms · (auth): /login, /register
│       ├── components/      # auth, landing, prices, legal, layout, ui
│       ├── data/            # Data mock (landing, prices, auth, legal)
│       ├── lib/             # api/auth.ts, schemas (Zod), routes, format, storage, cn
│       └── types/
├── docs/ingredient-price-sync.md
├── README.md
└── budgetin 1.jpg           # Gambar (kemungkinan desain/referensi UI)
```

## 4. Arsitektur Backend: Concept + Sync

Pola utama: setiap **concept** adalah paket terisolasi (SQL sendiri, kode `sqlc` di `db/`, `service.go`) dan **tidak boleh import concept lain** (dipaksa `depguard` di `.golangci.yml`). Relasi antar-concept hanya lewat ID, tanpa foreign key lintas concept. Koordinasi dilakukan di `internal/syncs/`.

| Concept | Tanggung jawab |
| :--- | :--- |
| `auth` | users, hash password bcrypt, token JWT |
| `ingredient` | Master bahan; `UpsertByExternalCode` |
| `region` | Hierarki provinsi → kab/kota |
| `datasource` | Atribusi sumber data |
| `priceobservation` | Harga per bahan/wilayah/tanggal; `ListLatest` (`DISTINCT ON`), `ListHistory` |
| `recipe` | Resep dan bahan resep |
| `category` | Kategori resep |

### Syncs
- **`price_engine_client.go`** — HTTP client (timeout 30 dtk) ke `PRICE_ENGINE_URL` (default `https://harga-pangan.fly.dev`): `/komoditas`, `/wilayah?provinsi=`, `/harga/terbaru?provinsi=`. Target default `Jawa Timur`.
- **`price_sync.go`** — `SyncProvinceSnapshot`, `ListLatestPrices`, `GetPriceHistory`. Upsert idempoten.
- **`recipe_parser.go`** — Parsing bahan dari teks resep (ada unit test).
- **`recipe_budget.go`** (~770 baris) —
  - `ImportCSV`: impor resep (limit per kategori), cocokkan bahan ke master (status match: matched / pantry staple / unmatched), dan `seedLocalBaselinePrices` (sumber "Estimasi Pasar Lokal" untuk bahan tanpa harga PIHPS).
  - `RecommendRecipes`: rekomendasi sesuai filter budget.
  - `GetRecipeDetail`: detail resep dengan porsi dan wilayah; fallback wilayah (kab/kota → provinsi).
  - `estimateRecipeCost` menskalakan biaya ke jumlah porsi, dibulatkan ke Rp500 (`roundTo500`).

## 5. Database (Neon PostgreSQL)

Migrasi `goose` (kolom ringkas):

**00001_init_schema** — `users` (role default `user`), `ingredients`, `recipes`, `recipe_ingredients` (`raw_ingredient_name`, `match_status`), `recipe_categories`, `recipe_category_mapping`, `user_favorite_recipes`, `regions` (self-FK `parent_region_id`), `data_sources`, `price_observations` (harga `DECIMAL(15,2)`, `observed_at`, `fetched_at`).

**00002_price_sync_constraints** — `ingredients.external_code` unik (mis. `com_1`); unik `(region_level, name)`; unik `data_sources.name`; unik `price_observations (ingredient_id, region_id, source_id, observed_at)`; indeks `(ingredient_id, region_id, observed_at DESC)` dan `(region_id, observed_at DESC)`.

**00003_recipe_extensions** — `recipes.cook_time_minutes` (default 30), `recipes.steps`; unik `external_recipe_id` (impor CSV idempoten); indeks nama resep; indeks `recipe_ingredients`; unik nama kategori.

Harga **tidak** disimpan di `ingredients` karena berbeda per wilayah, tanggal, dan sumber.

## 6. REST API (`/api/v1`)

| Method | Path | Akses |
| :--- | :--- | :--- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Publik |
| GET | `/auth/me` | Login |
| GET | `/ingredients`, `/ingredients/{id}` | Publik (query `search`, `category`) |
| POST/PUT | `/ingredients`, `/ingredients/{id}` | admin, contributor |
| DELETE | `/ingredients/{id}` | admin |
| GET | `/regions` | Publik (query `level`, `search`) |
| GET | `/prices/latest`, `/prices/history` | Publik |
| POST | `/prices/sync` | admin |
| GET | `/categories` | Publik |
| GET | `/recipes/recommend`, `/recipes/{id}` | Publik |

Auth: cookie `session_token` (HttpOnly) berisi JWT; middleware `RequireAuth` dan `RequireRole(...)`. Ada `cors.go` (+test). Health check tersedia di `GET /healthz`.

## 7. Alur Data

```text
PIHPS BI → budgetin-price-engine (Fly.io, scrape harian 07:30 WIB)
        → Sync (cmd/seed atau POST /prices/sync) → Backend Go → Neon
        → Read (GET /prices/latest, /recipes/recommend) → Frontend Next.js
CSV resep → cmd/import-recipes → recipes + recipe_ingredients (+ baseline harga lokal)
```

## 8. Frontend

- **Routing** (`lib/routes.ts`): `/`, `/login`, `/register`, `/terms`, `/ingredient-prices`, `/#resep`.
- **Route group**: `(main)` memakai Navbar + Footer; `(auth)` memakai layout split.
- **Komponen**: `auth` (LoginForm, RegisterForm, AuthProvider, AuthSplitLayout), `landing` (Hero, carousel resep, kartu harga, filter resep), `prices` (tabel, filter, paginasi, modal riwayat harga, badge delta), `legal` (modal S&K), `layout`, `ui` (Button, TextInput, SelectInput, PasswordInput, dll.).
- **Auth terhubung ke API Go**: `lib/api/auth.ts` memakai `fetch` dengan `credentials: "include"`, validasi respons Zod (`lib/schemas`), kelas `ApiError`.
- **Masih mock**: `src/data/*.mock.ts` (landing, prices, auth, legal) masih dipakai oleh landing page dan katalog harga. Integrasi ke endpoint harga/resep belum terlihat selesai.
- Ada `frontend/AGENTS.md` (aturan otomatis Next.js: baca docs di `node_modules/next/dist/docs/`).
- Belum ada `.env.example` di frontend (README menyebut ada) dan `NEXT_PUBLIC_API_URL`.

## 9. Riwayat Git (lama → baru)

1. `8753bdf` setup Next.js awal
2. `ed6a613` setup backend Go + Neon + folder docs
3. `41718cf` README
4. `17d2433` migrasi Neon, sqlc, JWT cookie auth
5. `8ed2849` UI login/register/landing responsif
6. `11b3913` select region manual + S&K
7. `fd8048e` concept ingredient, sync harga Jatim, REST API
8. `9de0680` redesign landing, tabel harga bahan, Zod auth
9. `b095320` navbar satu baris tanpa search
10. `770952c` concept resep, importer CSV, API rekomendasi budget
11. `2cf42b9` hubungkan auth frontend ke Go API + Neon
12. `df873fe` merge `origin/main` (terbaru)

Working tree bersih saat dicek (tidak ada perubahan belum di-commit).

## 10. Setup Lokal

```bash
# Backend
cd backend && cp .env.example .env     # isi DATABASE_URL, JWT_SECRET, (opsional) PRICE_ENGINE_URL, PORT
go run ./cmd/api                       # http://localhost:8080
go run ./cmd/seed                      # sinkron harga awal
go run ./cmd/import-recipes            # impor resep CSV
go test -v -race ./...

# Frontend
cd frontend && npm install && npm run dev   # http://localhost:3000
```

| Variabel | Fungsi |
| :--- | :--- |
| `DATABASE_URL` | Koneksi Neon (wajib; server berhenti jika kosong) |
| `PORT` | Default 8080 |
| `JWT_SECRET` | Penandatanganan JWT |
| `PRICE_ENGINE_URL` | Default `https://harga-pangan.fly.dev` |
| `NEXT_PUBLIC_API_URL` | Base URL API untuk frontend |

Server menerapkan timeout: ReadHeader 5 dtk, Read 15 dtk, Write 45 dtk, Idle 60 dtk.

## 11. Temuan & Ketidaksesuaian

1. **README salah perintah run**: tertulis `go run main.go`, padahal entry point ada di `backend/cmd/api/main.go`.
2. **README menyebut file docs yang belum ada**: `part-a-vsd.md`, `part-b-design.md`, `openapi.yaml`, `weekly.md`, `ai-log.md`, `ai-use-report.md`. Di `docs/` hanya ada `ingredient-price-sync.md`.
3. README menyebut `internal/db/` dan `frontend/.env.example`, tetapi keduanya tidak ada di repo.
4. Link live URL dan NIM masih placeholder.
5. Data frontend masih mock, belum terhubung ke API harga/resep.
6. Seluruh 6 concept (category, datasource, ingredient, priceobservation, recipe, region) sudah ada lengkap.
7. Tidak terlihat konfigurasi CI (`.github/workflows`) maupun Playwright, padahal disebut di README.
8. `budgetin 1.jpg` (1,8 MB) di root repo sebaiknya dipindah ke `docs/` atau `assets/`.

## 12. Langkah Lanjutan yang Disarankan

- Perbaiki README (perintah run, struktur, daftar docs).
- Tambahkan `frontend/.env.example` dan konfigurasi `NEXT_PUBLIC_API_URL`.
- Ganti mock frontend dengan API `/prices/latest`, `/prices/history`, `/recipes/recommend`.
- Buat `docs/openapi.yaml` berdasarkan tabel API di atas.
- Tambahkan CI GitHub Actions (lint, vet, test, govulncheck).
