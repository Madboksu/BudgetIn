# Dokumentasi Backend BudgetIn & Panduan Live Coding

Dokumen ini merangkum arsitektur lengkap backend **BudgetIn** (Go + Chi + PostgreSQL/Neon + `sqlc`), daftar seluruh endpoint REST API, alur kalkulasi harga resep, serta panduan praktis untuk **live coding** saat presentasi/ujian bersama dosen.

---

## 1. Gambaran Umum Tech Stack & Entrypoint

| Komponen | Teknologi / Lokasi |
| :--- | :--- |
| **Bahasa & Runtime** | Go (`go 1.26.6`) — [go.mod](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/go.mod) |
| **HTTP Router & Middleware** | `github.com/go-chi/chi/v5` — [router.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/router.go) |
| **Database & Driver** | PostgreSQL (Neon) + `pgx/v5/pgxpool` — [main.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/cmd/api/main.go) |
| **Query Builder / ORM** | **sqlc** (SQL murni → code-gen Go type-safe) — [sqlc.yaml](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/sqlc.yaml) |
| **Auth** | JWT (`golang-jwt/jwt/v5`) + `bcrypt` (`golang.org/x/crypto`) dalam HttpOnly Cookie `session_token` — [auth_handler.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/auth_handler.go) |
| **Validasi Input** | `go-playground/validator/v10` |
| **HTML Scraper** | `golang.org/x/net/html` — [siskaperbapo_client.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/siskaperbapo_client.go) |

### 3 Binary CLI (`backend/cmd/`)
1. **`cmd/api/main.go`** — Menjalankan HTTP API server (`PORT`, default `8080`), membuat `pgxpool` ke Neon, dan memanggil `api.NewRouter(pool)`.
2. **`cmd/seed/main.go`** — Menarik data harga pangan ke database:
   - Dari `budgetin-price-engine` (PIHPS BI) via `PriceSync.SyncProvinceSnapshot` / `BackfillProvinceHistory`.
   - Dari `siskaperbapo.jatimprov.go.id` (khusus Jawa Timur) via `PriceSync.SyncSiskaperbapoJatim`.
   - Flag penting: `-siskaperbapo-only`, `-siskaperbapo=true|false`, `-days=1..90`, `-province="Jawa Timur"`.
3. **`cmd/import-recipes/main.go`** — Membaca `Indonesian_Food_Recipes.csv` (`-csv`, `-per-category`), memecah bahan dengan `ParseIngredientsField`, mencocokkan ke master `ingredients` (PIHPS + SISKAPERBAPO), lalu menyimpan ke `recipes`, `categories`, dan `recipe_ingredients`.

---

## 2. Arsitektur Backend (Concept-Driven + Syncs)

Backend menggunakan pola pemisahan **3 lapis utama** di dalam `backend/internal/`:

```mermaid
flowchart LR
    Client["Frontend / Client"] --> Router["internal/api (Router & Handler)"]
    Router --> Syncs["internal/syncs (Orkestrasi & Bisnis Logika)"]
    Router --> Concepts["internal/concepts/* (Domain CRUD + sqlc)"]
    Router --> Auth["internal/auth (JWT, Bcrypt, User)"]
    Syncs --> Concepts
    Syncs --> External["PIHPS Price Engine & SISKAPERBAPO Jatim"]
    Concepts --> DB[("PostgreSQL / Neon")]
    Auth --> DB
```

### Penjelasan Tiap Folder
1. **`internal/api/`** *(Transport / HTTP Layer)*
   - Menerima HTTP request, parse URL param/query/JSON body, validasi input, panggil `service` atau `syncs`, lalu tulis JSON response & HTTP status code.
   - File: `router.go`, `cors.go`, `auth_handler.go`, `ingredient_handler.go`, `price_handler.go`, `recipe_handler.go`, `favorite_handler.go`.
2. **`internal/concepts/<domain>/`** *(Domain & Data Access Layer)*
   - Tiap konsep bisnis berdiri sendiri dengan 3 komponen:
     - `queries.sql` — Query SQL murni untuk `sqlc`.
     - `db/` — Hasil generate otomatis `sqlc` (`db.go`, `models.go`, `queries.sql.go`) — **jangan diedit manual**.
     - `service.go` — Pembungkus `db.Queries` + validasi UUID/error domain (`ErrNotFound`, `ErrInvalidID`).
   - Daftar domain: `ingredient`, `region`, `datasource`, `priceobservation`, `recipe`, `category`, `favorite`.
3. **`internal/syncs/`** *(Orchestration & Business Logic Layer)*
   - Menggabungkan beberapa `concepts` sekaligus, termasuk **in-memory cache** (TTL 10 menit) yang dipanaskan saat startup (`WarmCache` di `router.go`):
     - `price_engine_client.go` & `price_sync.go` — Sinkronisasi harga PIHPS BI, daftar wilayah Jawa Timur, harga terbaru, dan riwayat harga.
     - `siskaperbapo_client.go` & `siskaperbapo_sync.go` — Scraping HTML `POST` komoditas tambahan Jawa Timur dari SISKAPERBAPO Jatim.
     - `recipe_parser.go` — Parsing teks bahan resep CSV (`qty`, `unit`, `MatchKey`, `pantry_staple`/`matched`/`unmatched`) & konversi satuan ke kg (`UnitToKg`).
     - `recipe_budget.go` — `ImportCSV`, `RecommendRecipes` (hitung estimasi biaya total resep sesuai `servings` & `region` lalu filter `budget`), dan `GetRecipeDetail`.
     - `favorite_sync.go` — Mengelola resep favorit user + perhitungan ulang estimasi harga sesuai porsi tersimpan.
4. **`internal/auth/`** *(Autentikasi & Otorisasi)*
   - Hash password dengan `bcrypt`, buat & verifikasi JWT (`UserID`, `Email`, `Role`), simpan di cookie `session_token` (`HttpOnly`).

> [!IMPORTANT]
> **Aturan emas `sqlc`:** Jika saat live coding Anda mengubah atau menambah query SQL di `queries.sql`, Anda **wajib** menjalankan `sqlc generate` dari folder `backend/` agar `queries.sql.go` ikut ter-update (atau jika `sqlc` tidak terpasang, pahami bahwa file di `db/` adalah hasil generate).

---

## 3. Daftar Lengkap Endpoint API

Base URL lokal: `http://localhost:8080`

### A. Health Check
| Method | Path | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/healthz` | Publik | Cek koneksi ke PostgreSQL/Neon (`200 OK` / `503 Service Unavailable`). |

### B. Auth (`/api/v1/auth`)
| Method | Path | Auth | Body / Parameter | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Publik | JSON: `name` (min 2), `email`, `password` (min 8) | Daftar akun baru (`role` default `user`) + set cookie `session_token`. |
| `POST` | `/api/v1/auth/login` | Publik | JSON: `email`, `password`, `remember_me` (bool) | Login + set cookie `session_token` (1 hari / 7 hari jika `remember_me`). |
| `POST` | `/api/v1/auth/logout` | Publik | - | Hapus cookie `session_token`. |
| `GET` | `/api/v1/auth/me` | Login (`RequireAuth`) | - | Mengembalikan profil & role user yang sedang login. |

### C. Ingredients (`/api/v1/ingredients`)
| Method | Path | Auth / Role | Body / Query | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/ingredients` | Publik | Query: `search`, `category` | Daftar semua bahan pangan. |
| `GET` | `/api/v1/ingredients/{id}` | Publik | Path: `id` (UUID) | Detail satu bahan pangan. |
| `POST` | `/api/v1/ingredients` | `admin` / `contributor` | JSON: `name`*, `category`, `base_unit`, `external_code` | Tambah bahan pangan baru (`201 Created`). |
| `PUT` | `/api/v1/ingredients/{id}` | `admin` / `contributor` | Path: `id`, JSON sama seperti `POST` | Update bahan pangan. |
| `DELETE` | `/api/v1/ingredients/{id}` | `admin` | Path: `id` (UUID) | Hapus bahan pangan. |

### D. Regions & Prices (`/api/v1/regions`, `/api/v1/prices`)
| Method | Path | Auth / Role | Body / Query | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/regions` | Publik | Query: `level` (`provinsi`/`kabupaten_kota`), `search`, `province` (default `Jawa Timur`) | Daftar wilayah (hasil cache 10 menit). |
| `GET` | `/api/v1/prices/latest` | Publik | Query: `region_id`, `region`, `ingredient_id`, `search`, `category` | Harga pangan terbaru per bahan & wilayah. |
| `GET` | `/api/v1/prices/history` | Publik | Query: `ingredient_id`*, `region_id`*, `days` (`1..90`, default `30`) | Riwayat harga harian bahan di wilayah tertentu. |
| `POST` | `/api/v1/prices/sync` | `admin` | JSON: `province` (opsional, default `Jawa Timur`) | Trigger manual sinkronisasi dari `budgetin-price-engine`. |

### E. Categories & Recipes (`/api/v1/categories`, `/api/v1/recipes`)
| Method | Path | Auth | Query / Path | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Publik | - | Daftar seluruh kategori resep (`Olahan Ayam`, `Olahan Ikan`, dll.). |
| `GET` | `/api/v1/recipes/recommend` | Publik | Query: `budget` (>= 0), `servings` (`1..50`, default `2`), `region_id`, `region`, `search`, `category`, `sort`, `limit` (`1..200`, default `50`) | Hitung estimasi harga resep sesuai porsi & wilayah, lalu kembalikan resep yang masuk budget. |
| `GET` | `/api/v1/recipes/{id}` | Publik | Path: `id` (UUID), Query: `servings` (`1..50`, default `2`), `region_id`, `region` | Detail resep lengkap dengan rincian harga per bahan. |

### F. Favorites (`/api/v1/favorites`) — Wajib Login (`RequireAuth`)
| Method | Path | Auth | Body / Query / Path | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/favorites` | Login | Query: `servings` (`1..50`), `region_id`, `region` | Daftar resep favorit user beserta estimasi biayanya. |
| `POST` | `/api/v1/favorites/{recipe_id}` | Login | Path: `recipe_id`, JSON opsional: `servings` (`1..50`, default `2`) | Simpan resep ke favorit (`201 Created`). |
| `PATCH` | `/api/v1/favorites/{recipe_id}` | Login | Path: `recipe_id`, JSON: `servings` (`1..50`)*, Query: `region_id`, `region` | Ubah jumlah porsi tersimpan & hitung ulang estimasi biaya. |
| `DELETE` | `/api/v1/favorites/{recipe_id}` | Login | Path: `recipe_id` | Hapus resep dari favorit. |

---

## 4. Skema Database (`backend/migrations/`)

1. **`00001_init_schema.sql`** — Tabel inti: `users`, `regions`, `data_sources`, `ingredients`, `price_observations`, `recipes`, `recipe_ingredients`, `categories`, `recipe_categories`, `user_favorites`.
2. **`00002_price_sync_constraints.sql`** — Menambahkan `external_code` & constraint unik untuk upsert `ingredients`, `regions`, dan `price_observations` (`ON CONFLICT (ingredient_id, region_id, source_id, observed_at)`).
3. **`00003_recipe_extensions.sql`** — Ekstensi tabel resep (`match_key`, `match_status`, `slug`, dll.).
4. **`00004_favorite_servings.sql`** — Kolom `saved_servings` pada `user_favorites`.

---

## 5. Panduan Belajar & Simulasi Live Coding untuk Dosen

Saat live coding bersama dosen, permintaan biasanya berkisar pada **menambah/mengubah endpoint**, **mengubah aturan validasi/filter**, **mengubah kalkulasi harga**, atau **mengubah role/permission**. Hafalkan peta lokasi file berikut agar Anda bisa langsung menuju baris yang tepat dalam hitungan detik:

### Peta Cepat "Kalau Dosen Minta X → Buka File Y"

| Permintaan Dosen | File yang Dibuka | Bagian yang Diubah |
| :--- | :--- | :--- |
| **"Tambah endpoint baru / ubah URL route"** | [router.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/router.go) + handler terkait | Tambah `r.Get(...)` / `r.Post(...)` di `/api/v1` dan buat method handler-nya. |
| **"Ubah batas `servings`, `limit`, atau `days`"** | [recipe_handler.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/recipe_handler.go), [favorite_handler.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/favorite_handler.go), [price_handler.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/price_handler.go) | Cek `strconv.Atoi` & kondisi `if v < 1 \|\| v > 50` / `200` / `90`. |
| **"Ubah syarat password / validasi register"** | [auth_handler.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/auth_handler.go#L37-L41) | Tag `validate:"required,min=8"` di `registerRequest`. |
| **"Buka/tutup akses role endpoint (misal `contributor` boleh delete)"** | [router.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/router.go#L112-L136) | Middleware `RequireRole("admin", "contributor")`. |
| **"Ubah CORS agar domain baru boleh akses API"** | [cors.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/api/cors.go) | Cek daftar `AllowedOrigins` / `CORS_ALLOWED_ORIGINS`. |
| **"Ubah cara hitung konversi satuan / matching bahan resep"** | [recipe_parser.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/recipe_parser.go) | `pantryKeywords`, `pihpsRules`, `siskaperbapoRules`, dan `UnitToKg`. |
| **"Tambah komoditas baru dari SISKAPERBAPO Jatim"** | [siskaperbapo_client.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/siskaperbapo_client.go#L30-L50) | Tambah entry ke `DefaultSiskaperbapoCommodities` + rule di `recipe_parser.go`. |
| **"Ubah logika sorting/filter rekomendasi resep"** | [recipe_budget.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/recipe_budget.go) | Method `RecommendRecipes`. |
| **"Ubah durasi cache harga / resep (saat ini 10 menit)"** | [price_sync.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/price_sync.go#L22) | Konstanta `defaultCacheTTL = 10 * time.Minute`. |

---

### Latihan Skenario Live Coding (Siap Pakai)

#### Skenario 1: Menambah Query Parameter Filter Baru (Contoh: filter `max_servings` atau `sort`)
1. Buka handler di `internal/api/recipe_handler.go` → baca query via `r.URL.Query().Get("nama_param")`.
2. Validasi nilainya; jika salah, kembalikan `writeJSON(w, http.StatusBadRequest, map[string]string{"error": "..."})`.
3. Tambahkan field baru di struct `syncs.RecommendFilter`, kirim dari handler ke `h.recipeBudget.RecommendRecipes(...)`.
4. Terapkan filter/sort tersebut di `RecommendRecipes` dalam `internal/syncs/recipe_budget.go`.

#### Skenario 2: Menambah Endpoint Baru (Contoh: `GET /api/v1/recipes/stats`)
1. Buat method `(h *RecipeHandler) Stats(w http.ResponseWriter, r *http.Request)` di `internal/api/recipe_handler.go`.
2. Daftarkan `r.Get("/stats", recipeHandler.Stats)` di dalam `r.Route("/recipes", ...)` pada `internal/api/router.go` (**di atas** `r.Get("/{id}", ...)` agar `/stats` tidak dianggap sebagai `{id}`).
3. Test dengan `go test ./...` dan `curl http://localhost:8080/api/v1/recipes/stats`.

#### Skenario 3: Menambah Role/Auth pada Endpoint
1. Di `internal/api/router.go`, bungkus route dengan `r.Group`:
   ```go
   r.Group(func(r chi.Router) {
       r.Use(authHandler.RequireAuth)
       r.Use(RequireRole("admin"))
       r.Post("/contoh", handler.Contoh)
   })
   ```
2. Jika butuh `UserID` atau `Role` di dalam handler, ambil dari context:
   ```go
   claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
   ```

---

### Checklist Sebelum Demo / Live Coding Dimulai
1. Pastikan `backend/.env` sudah terisi (`DATABASE_URL`, `JWT_SECRET`, `PORT=8080`).
2. Pastikan server bisa jalan lokal:
   ```powershell
   cd backend
   go run ./cmd/api
   ```
3. Pastikan unit test hijau sebelum mulai demo:
   ```powershell
   go test ./...
   ```
4. Simpan 1 tab terminal untuk menjalankan `curl` / `Invoke-RestMethod` atau buka Postman/Thunder Client untuk menguji endpoint secara langsung di depan dosen.

---

## 6. Struktur Lengkap Folder & File Backend (`backend/`)

Berikut fungsi dari setiap folder dan file di dalam `backend/`:

### Root `backend/`
- **`go.mod` / `go.sum`** — Daftar dependency Go (`chi/v5`, `pgx/v5`, `jwt/v5`, `validator/v10`, `godotenv`, `x/crypto`, `x/net`, `x/sync`).
- **`sqlc.yaml`** — Konfigurasi `sqlc` untuk men-generate kode Go dari file `queries.sql` di `internal/auth` dan `internal/concepts/*`.
- **`.env`** *(lokal, tidak di-commit)* — Menyimpan `DATABASE_URL`, `DATABASE_URL_POOLED`, `JWT_SECRET`, `PORT`.

### `backend/cmd/` (Entrypoint CLI & Server)
- **`cmd/api/main.go`** — Menjalankan HTTP server API (`PORT=8080`), inisialisasi `pgxpool` ke Neon, dan memasang `api.NewRouter(pool)`.
- **`cmd/seed/main.go`** — CLI untuk sinkronisasi harga pangan ke database (PIHPS BI via `budgetin-price-engine` dan/atau SISKAPERBAPO Jawa Timur dengan flag `-siskaperbapo-only`).
- **`cmd/import-recipes/main.go`** — CLI untuk mengimpor resep dari `Indonesian_Food_Recipes.csv` ke database sekaligus mencocokkan bahan resep ke master `ingredients`.

### `backend/migrations/` (Skema Database PostgreSQL)
- **`00001_init_schema.sql`** — Membuat tabel utama (`users`, `regions`, `data_sources`, `ingredients`, `price_observations`, `recipes`, `recipe_ingredients`, `categories`, `recipe_categories`, `user_favorites`).
- **`00002_price_sync_constraints.sql`** — Menambah kolom `external_code` dan unique constraint untuk proses upsert harga & wilayah.
- **`00003_recipe_extensions.sql`** — Ekstensi kolom resep (`match_key`, `match_status`, `slug`, dll.).
- **`00004_favorite_servings.sql`** — Menambah kolom `saved_servings` di tabel `user_favorites`.

### `backend/internal/api/` (HTTP Router, Middleware, & Handler)
- **`router.go`** — Mendefinisikan seluruh route `/healthz` dan `/api/v1/*`, memasang middleware global (`Logger`, `Recoverer`, `Timeout`, `CORSMiddleware`), serta memanaskan cache (`WarmCache`).
- **`cors.go`** / **`cors_test.go`** — Pengaturan CORS agar frontend (localhost & Vercel) boleh mengakses API beserta unit test-nya.
- **`auth_handler.go`** / **`auth_live_test.go`** — Handler `Register`, `Login`, `Logout`, `Me`, serta middleware `RequireAuth` dan `RequireRole`.
- **`ingredient_handler.go`** — Handler CRUD master bahan pangan (`/ingredients`).
- **`price_handler.go`** / **`price_live_test.go`** — Handler `ListRegions`, `LatestPrices`, `PriceHistory`, dan `SyncPrices`.
- **`recipe_handler.go`** — Handler `ListCategories`, `Recommend`, dan `GetDetail`.
- **`favorite_handler.go`** — Handler `List`, `Add`, `UpdateServings`, dan `Remove` untuk resep favorit user.

### `backend/internal/auth/` (Autentikasi & User)
- **`service.go`** — Logika register, login, hash password (`bcrypt`), serta pembuatan & verifikasi JWT.
- **`queries.sql`** — Query SQL untuk tabel `users`.
- **`db/`** — Kode Go hasil generate `sqlc` (`db.go`, `models.go`, `queries.sql.go`).

### `backend/internal/concepts/` (Domain CRUD per Tabel)
Setiap subfolder di bawah ini memiliki pola yang sama (`queries.sql`, `service.go`, dan `db/` hasil generate `sqlc`):
- **`category/`** — CRUD kategori resep (`Olahan Ayam`, `Olahan Ikan`, dll.).
- **`datasource/`** — CRUD sumber data harga (`PIHPS Bank Indonesia`, `SISKAPERBAPO Jawa Timur`).
- **`favorite/`** — CRUD data resep favorit user (`user_favorites`).
- **`ingredient/`** — CRUD master bahan pangan (`ingredients`).
- **`priceobservation/`** — CRUD & bulk upsert observasi harga harian (`price_observations`).
- **`recipe/`** — CRUD resep dan bahan resep (`recipes`, `recipe_ingredients`).
- **`region/`** — CRUD wilayah provinsi dan kab/kota (`regions`).

### `backend/internal/syncs/` (Orkestrasi, Scraper, Cache, & Kalkulasi)
- **`price_engine_client.go`** / **`price_engine_client_test.go`** — HTTP client ke `budgetin-price-engine` (PIHPS BI).
- **`price_sync.go`** — Orkestrasi sinkronisasi PIHPS ke database + in-memory cache (`ListRegions`, `ListLatestPrices`, `GetPriceHistory`).
- **`siskaperbapo_client.go`** / **`siskaperbapo_client_test.go`** — Scraper HTML `POST` ke `siskaperbapo.jatimprov.go.id/harga-komoditas` untuk komoditas pangan tambahan Jawa Timur.
- **`siskaperbapo_sync.go`** — Menyimpan hasil scraping SISKAPERBAPO Jatim ke database dan mencocokkan nama wilayah dengan data PIHPS.
- **`recipe_parser.go`** / **`recipe_parser_test.go`** — Parser teks bahan resep CSV, pencocokan keyword (`pihps:` & `siskaperbapo:`), dan konversi satuan ke kg (`UnitToKg`).
- **`recipe_budget.go`** — Impor CSV resep, kalkulasi estimasi biaya resep per porsi & wilayah (`RecommendRecipes`), dan detail resep (`GetRecipeDetail`).
- **`favorite_sync.go`** — Menggabungkan data favorit user dengan kalkulasi estimasi biaya resep terbaru.

---

## 7. Cara Menonaktifkan Pembulatan Harga Resep

Jika saat live coding dosen meminta agar harga **tidak dibulatkan**, ubah 2 bagian di [recipe_budget.go](file:///c:/Users/HYPE%20AMD/Downloads/bram/wm/semseter-3/web_lanjut/rev/BudgetIn/backend/internal/syncs/recipe_budget.go):

1. **Pembulatan harga per bahan (baris 696):**
   ```go
   // Sebelum:
   est = math.Round(kg * unitPrice)

   // Sesudah (tanpa pembulatan, atau pakai *100 / 100 untuk 2 desimal):
   est = kg * unitPrice
   ```
2. **Pembulatan total biaya resep ke kelipatan Rp 500 (baris 818):**
   ```go
   // Sebelum:
   rounded := math.Round(v/500) * 500

   // Sesudah (langsung kembalikan nilai asli tanpa kelipatan 500):
   return v
   ```
3. **Catatan di Frontend:** Pastikan formatter Rupiah (`Intl.NumberFormat('id-ID', ...)`) di frontend tidak mengunci `maximumFractionDigits: 0` jika ingin menampilkan angka desimal di belakang koma.
