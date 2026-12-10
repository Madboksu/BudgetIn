# Dokumentasi Testing — BudgetIn

Dokumen ini merangkum seluruh **15 file testing otomatis** di proyek BudgetIn (Backend Go Unit/Integration Test, Frontend Vitest Unit Test, dan Frontend Playwright E2E Test), fungsi masing-masing test, serta cara menjalankannya.

---

## Ringkasan Lapisan Testing

| Lapisan | Tool | Jumlah File | Fokus Pengujian |
| :--- | :--- | :---: | :--- |
| **Backend Unit Test** | Go `testing` | 7 file | Parser bahan & satuan, filter provinsi Jawa Timur, kalkulasi biaya resep, konversi numerik, validasi porsi, CORS, parser HTML SISKAPERBAPO |
| **Backend Live DB Smoke Test** | Go `testing` + Neon DB | 2 file | Alur Auth (register/login/me/logout) dan API harga/resep langsung ke Neon PostgreSQL (aktif dengan `RUN_LIVE_DB_TEST=1`) |
| **Frontend Unit Test** | Vitest | 3 file | Skema validasi Zod, filter resep & preferensi, builder URL route, formatter Rupiah/durasi/porsi |
| **Frontend E2E Test** | Playwright (Chromium) | 3 file (+ 1 helper) | Simulasi user asli di browser: harga pangan, popup budget & session cookie, login, simpan resep, dan porsi campur per kartu |

---

## 1. Backend Go Tests (`backend/`)

### A. Unit Tests (Offline — Cepat, Tanpa Koneksi DB)

#### 1. `backend/internal/api/cors_test.go`
- **`TestCORSMiddlewarePreflight`**
  - Menguji middleware `CORSMiddleware` pada preflight request `OPTIONS` dan origin yang diizinkan (`FRONTEND_ORIGIN`).
  - Memastikan header `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, dan `Access-Control-Allow-Methods` terpasang dengan benar agar cookie auth `HttpOnly` berfungsi.

#### 2. `backend/internal/concepts/favorite/service_test.go`
- **`TestNormalizeServings`**
  - Menguji batas aman fungsi `normalizeServings`: nilai `0` atau negatif otomatis kembali ke default `2`, nilai valid (`4`) dipertahankan, dan nilai melebihi batas (`100`) di-clamp ke maksimal `50`.

#### 3. `backend/internal/concepts/priceobservation/service_test.go`
- **`TestFloatNumericRoundTrip`**
  - Menguji konversi bolak-balik `float64` ↔ `pgtype.Numeric` untuk nilai Rupiah bulat, desimal takaran, dan nol agar tidak ada kehilangan presisi saat disimpan ke PostgreSQL.
- **`TestFloatToNumeric_RejectsInvalid`**
  - Memastikan nilai invalid (`NaN`, `Inf`) ditolak dengan error.

#### 4. `backend/internal/syncs/price_engine_client_test.go`
- **`TestPriceEngineClient_Endpoints`**
  - Menguji HTTP client `PriceEngineClient` (`/komoditas`, `/wilayah`, `/harga/terbaru`) menggunakan mock `http.RoundTripper` tanpa menembak jaringan asli, sekaligus memastikan parameter `provinsi=Jawa Timur` selalu dikirim.
- **`TestFilterRegionsByProvince_JawaTimurOnly`**
  - Memastikan `filterRegionsByProvince` hanya meloloskan provinsi `Jawa Timur` beserta kabupaten/kota turunannya, dan membuang wilayah provinsi lain (mis. Jawa Barat / Kota Bandung).

#### 5. `backend/internal/syncs/recipe_budget_test.go`
- **`TestEstimateRecipeCost_ScalesWithServings`**
  - Menguji perhitungan estimasi biaya `estimateRecipeCost`: skala porsi 2 → 4 porsi (biaya naik proporsional dan dibulatkan ke kelipatan Rp 500), serta mengabaikan `pantry_staple` (garam).
- **`TestResolveRegionsFromSlice_AndPriceFallback`**
  - Menguji pemilihan wilayah target & fallback provinsi `Jawa Timur`, pengembalian `region.ErrNotFound` untuk ID tak dikenal, serta prioritas harga kota menimpa harga rata-rata provinsi (`buildPriceMapFromCatalog`).

#### 6. `backend/internal/syncs/recipe_parser_test.go`
- **`TestParseIngredientsField`**
  - Menguji pemecahan string bahan CSV berpemisah `--`, angka pecahan (`1/4`, `1 1/2`), satuan (`kg`, `siung`, `gelas`), dan klasifikasi `pantry_staple`.
- **`TestUnitToKg`**
  - Menguji konversi satuan (`gram`, `butir` telur, `siung` bawang) ke kilogram.
- **`TestClassifyIngredient_ExcludesFalsePositives`** *(26 kasus uji)*
  - Memastikan bahan olahan / berbeda jenis **tidak** salah tertaut ke PIHPS (`minyak wijen` ≠ minyak goreng, `gula merah` ≠ gula pasir, `tepung beras` ≠ beras, `bawang bombay`, `saus cabai`, `cabe hijau`, `telur puyuh/asin`, `bakso sapi`, `sosis/ceker ayam`).
  - Memastikan urutan aturan spesifik benar: `telur ayam` → `pihps:telur ayam` (bukan daging ayam), `ikan pindang tongkol` → `siskaperbapo:ikan tongkol` (bukan `kol/kubis`).

#### 7. `backend/internal/syncs/siskaperbapo_client_test.go`
- **`TestParseSiskaperbapoHTML`**
  - Menguji parsing tabel HTML SISKAPERBAPO Jawa Timur menjadi daftar komoditas & harga secara offline.
- **`TestNormalizeJatimRegionKey`**
  - Menguji normalisasi nama kabupaten/kota Jawa Timur agar konsisten dengan data wilayah di database.
- **`TestParseIngredientsField_SiskaperbapoMatches`**
  - Memastikan bahan tambahan (sayur, ikan, tepung, kacang, dll.) cocok ke prefix `siskaperbapo:*`.

---

### B. Live DB Integration / Smoke Tests (Opsional — Membutuhkan Neon DB)

> Secara default dilewati (`SKIP`) saat `go test ./...` biasa. Aktifkan dengan `RUN_LIVE_DB_TEST=1`.

#### 8. `backend/internal/api/auth_live_test.go`
- **`TestAuthLiveDBSmoke`**
  - Menguji alur penuh `POST /api/v1/auth/register` → `GET /api/v1/auth/me` → `POST /api/v1/auth/logout` → `POST /api/v1/auth/login` langsung terhadap router & database Neon PostgreSQL.

#### 9. `backend/internal/api/price_live_test.go`
- **`TestPricesLiveDBSmoke`**
  - Menguji endpoint `GET /api/v1/regions`, `GET /api/v1/prices/latest`, `GET /api/v1/prices/history`, `GET /api/v1/categories`, dan `GET /api/v1/recipes/recommend` langsung terhadap data live di Neon PostgreSQL.

---

## 2. Frontend Unit Tests — Vitest (`frontend/src/lib/__tests__/`)

Konfigurasi: `frontend/vitest.config.ts`.

#### 10. `frontend/src/lib/__tests__/schemas.test.ts`
- Menguji validasi Zod v4 untuk:
  - `loginSchema` (email valid/invalid, password kosong).
  - `registerSchema` (konfirmasi password tidak cocok, checkbox Syarat & Ketentuan belum dicentang).
  - `budgetPlannerSchema` (batas minimal budget Rp 5.000, wajib memilih `regionId`, serta preferensi opsional).

#### 11. `frontend/src/lib/__tests__/recipe-filters.test.ts`
- Menguji `matchesRecipeFilters` untuk preferensi (`tanpa-daging`, `tanpa-pedas`, `cepat-dimasak`) dan filter sidebar (`cookingStyles`, `flavors`, `mainIngredients`).
- Menguji `formatServingsRangeLabel` (`1–2 Porsi`, `3–4 Porsi`, `5+ Porsi`) dan `resolveRecipeThumbnail`.

#### 12. `frontend/src/lib/__tests__/routes-and-format.test.ts`
- Menguji builder URL (`buildRecipeDetailPath`, `buildPriceDetailPath`, `buildRecipesPath`) beserta query parameter `servings`, `region_id`, dan `search`.
- Menguji formatter tampilan Indonesia (`formatRupiah`, `formatDuration`, `formatServings`).

---

## 3. Frontend E2E Tests — Playwright (`frontend/e2e/`)

Konfigurasi: `frontend/playwright.config.ts` | Mock API helper: `frontend/e2e/helpers/mock-api.ts` (mencegat `/api/v1/*` agar tes browser berjalan cepat dan deterministik tanpa bergantung pada koneksi Neon DB).

#### 13. `frontend/e2e/prices.spec.ts`
- Membuka `/ingredient-prices`, memverifikasi daftar harga PIHPS Jawa Timur tampil.
- Mengubah dropdown wilayah ke Kota Malang dan memastikan harga berubah.
- Mengklik bahan menuju `/ingredient-prices/[id]` dan menguji perpindahan tab periode `7 Hari` dan `3 Bulan`.

#### 14. `frontend/e2e/recipes-planner.spec.ts`
- Membuka `/recipes` tanpa session cookie dan memastikan popup **Atur Budget Masakmu** otomatis terbuka.
- Menekan **Buat Rencana Menu**, memverifikasi kartu resep beserta badge `Hemat` tampil.
- Melakukan `reload()` halaman untuk membuktikan session cookie (`budgetin_budget_plan`) bertahan dan popup tidak muncul ulang.
- Mengklik tombol **Details** dan memastikan URL berpindah ke halaman detail `/recipes/[id]` (bukan popup).

#### 15. `frontend/e2e/auth-saved-recipes.spec.ts`
- Menguji validasi Zod di `/login` saat form kosong, lalu login dengan akun valid.
- Membuka `/recipes`, mengisi budget, lalu menyimpan 2 resep lewat ikon bookmark pada kartu.
- Membuka `/saved-recipes` melalui dropdown profil (`AccountMenu`).
- Mengubah porsi **hanya pada 1 kartu** (`1-2` → `3-4`) dan memverifikasi hanya estimasi biaya kartu tersebut yang berubah sementara kartu lain tetap.
- Menghapus 1 resep dari daftar tersimpan dan memastikan kartu hilang dari layar.

---

## 4. Cara Menjalankan Semua Test

Jalankan dari root folder `BudgetIn`:

```bash
# 1. Backend Go Unit Tests
go -C backend vet ./... && go -C backend test -v ./...

# 2. (Opsional) Backend Live DB Smoke Tests ke Neon
RUN_LIVE_DB_TEST=1 go -C backend test -v ./internal/api

# 3. Frontend Unit Tests (Vitest)
npm --prefix frontend run test:unit

# 4. Frontend E2E Tests (Playwright Chromium — headless)
npm --prefix frontend run test:e2e

# 5. Frontend E2E Tests (Mode Visual Interaktif)
npm --prefix frontend run test:e2e:ui

# 6. Buka Laporan HTML Playwright
npx --prefix frontend playwright show-report frontend/playwright-report

# 7. Lint & TypeScript Check
npm --prefix frontend run lint && ./frontend/node_modules/.bin/tsc -p frontend/tsconfig.json --noEmit
```
