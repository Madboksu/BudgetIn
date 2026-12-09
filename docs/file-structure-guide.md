# Panduan Struktur & Fungsi File BudgetIn (1 per 1)

Dokumen ini menjelaskan fungsi **setiap file** di repositori **BudgetIn** secara rinci — mencakup root, `docs/`, `frontend/` (Next.js 16 App Router + React 19 + Tailwind CSS v4 + Zod v4), dan `backend/` (Go + Chi + PostgreSQL/Neon + sqlc).

---

## Ringkasan Konvensi Folder Penting

### Di Frontend (`frontend/src/app/`)
- **Folder `(...)` (Route Group):** Mengelompokkan halaman dan memisahkan `layout.tsx` **tanpa ikut masuk ke URL**.
  - `(main)` → memakai Navbar + Footer (`/` , `/ingredient-prices`, `/recipes`, `/saved-recipes`, `/terms`).
  - `(auth)` → memakai layout split-screen tanpa Navbar/Footer (`/login`, `/register`).
- **Folder `[...]` (Dynamic Route):** Menangkap parameter dinamis dari URL (misal ID bahan atau ID resep) agar **1 file `page.tsx`** dapat melayani ribuan URL detail (`/recipes/[recipeId]`, `/ingredient-prices/[ingredientId]`).

### Di Backend (`backend/internal/`)
- **`concepts/`:** Domain bisnis mandiri yang masing-masing mengelola tabelnya sendiri (mengikuti pola *Concept Design*: `service.go` + `queries.sql` + hasil generate `sqlc` di `db/`).
- **`syncs/`:** Lapisan orkestrasi yang menggabungkan beberapa `concepts` sekaligus (misalnya sinkronisasi harga PIHPS, perhitungan estimasi biaya resep, dan daftar resep favorit dengan harga live).
- **`api/`:** Lapisan HTTP router (`chi`), middleware (CORS, auth, role), dan handler JSON.

---

## 1. Root & Dokumentasi (`/`, `docs/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `README.md` | Dokumentasi utama proyek: gambaran aplikasi, cara menjalankan backend Go dan frontend Next.js, serta daftar variabel environment. |
| `.gitignore` | Menentukan file/folder yang tidak boleh ikut ter-commit ke Git (seperti `.env`, `node_modules`, build artifacts). |
| `budgetin 1.jpg` | Aset gambar referensi desain / dokumentasi di root repositori (bukan file runtime aplikasi). |
| `docs/ingredient-price-sync.md` | Dokumentasi teknis arsitektur sinkronisasi harga bahan pangan dari PIHPS Bank Indonesia (`harga-pangan.fly.dev`) ke Neon PostgreSQL. |
| `docs/ai-log.md` | Log penggunaan AI (Part E2) yang mencatat tanggal, permintaan, output yang dipakai, hal yang ditolak/diubah, dan cara verifikasi. |
| `docs/file-structure-guide.md` | File ini — panduan rinci fungsi setiap file pada repositori BudgetIn. |

---

## 2. Frontend (`frontend/`)

### 2.1 Konfigurasi & File Root Frontend

| File | Fungsi Rinci |
| :--- | :--- |
| `frontend/package.json` | Daftar dependensi (`next` 16.5.1, `react` 19.3.1, `zod`, `tailwindcss` v4, `eslint`) dan script (`dev`, `build`, `start`, `lint`). |
| `frontend/package-lock.json` | Mengunci versi pasti seluruh dependensi npm agar instalasi konsisten di semua mesin. |
| `frontend/next.config.ts` | Konfigurasi Next.js: mengaktifkan `cacheComponents`, `partialPrefetching`, loader Tailwind Turbopack, serta **HTTP rewrites** yang meneruskan `/api/v1/*` dan `/healthz` ke `BACKEND_API_URL` (default `http://localhost:8080`) agar request frontend–backend berjalan *same-origin* untuk cookie auth. |
| `frontend/tsconfig.json` | Konfigurasi TypeScript ketat (`strict: true`) serta path alias `@/*` yang mengarah ke `./src/*`. |
| `frontend/eslint.config.mjs` | Konfigurasi ESLint Next.js 16 (termasuk aturan React 19 & React Compiler hooks). |
| `frontend/next-env.d.ts` | File deklarasi tipe bawaan Next.js agar TypeScript mengenali tipe internal Next.js (auto-generated). |
| `frontend/.env.example` | Contoh variabel environment frontend (`BACKEND_API_URL` / `NEXT_PUBLIC_API_URL`) untuk pengembangan maupun deploy. |
| `frontend/.gitignore` | Daftar abaian Git khusus folder `frontend/` (`.next`, `node_modules`, `.env*`, dll.). |
| `frontend/AGENTS.md` | Catatan panduan kerja Next.js 16 yang terpasang otomatis di proyek. |
| `frontend/README.md` | Dokumentasi bawaan starter Next.js. |
| `frontend/tsconfig.tsbuildinfo` | Cache incremental compiler TypeScript untuk mempercepat pengecekan tipe. |

### 2.2 Aset Statis (`frontend/public/`)

| File / Folder | Fungsi Rinci |
| :--- | :--- |
| `frontend/public/images/auth-cooking-placeholder.svg` | Ilustrasi panel visual pada halaman Login & Register (`AuthBrandPanel`). |
| `frontend/public/images/landing/ing-*.svg` | 5 ikon ilustrasi bahan pangan (`ing-beras`, `ing-telur`, `ing-ayam`, `ing-cabai`, `ing-minyak`) untuk strip harga di Landing Page. |
| `frontend/public/images/landing/dish-*.svg` & `recipe-*.svg` | Ilustrasi masakan (`dish-ayam-kecap`, `dish-kangkung`, `dish-lodeh`, `dish-sop-bakso`, `recipe-pecel`, `recipe-rawon`, `recipe-soto`, `recipe-tahu-telor`) yang dipakai sebagai thumbnail di Landing Page, katalog `/recipes`, dan `/saved-recipes`. |
| `frontend/public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` | Ikon SVG bawaan template awal Next.js (tidak dipakai langsung di UI utama BudgetIn). |

### 2.3 Halaman & Routing App Router (`frontend/src/app/`)

| File | URL / Peran | Fungsi Rinci |
| :--- | :--- | :--- |
| `frontend/src/app/layout.tsx` | Root Layout | Layout terluar seluruh aplikasi: memuat font `Geist` & `Geist_Mono`, metadata judul/SEO default, `globals.css`, dan membungkus aplikasi dengan `<AuthProvider>`. |
| `frontend/src/app/globals.css` | Global CSS | Import Tailwind CSS v4 dan mendefinisikan *design tokens* warna (`--color-canvas`, `--color-brand-primary`, `--color-ink-*`, status naik/turun) via `@theme`. |
| `frontend/src/app/favicon.ico` | Favicon | Ikon tab browser situs BudgetIn. |
| `frontend/src/app/(main)/layout.tsx` | Layout `(main)` | Layout bersama untuk halaman publik/utama: menampilkan `<Navbar />`, konten halaman (`children`), dan `<Footer />`. |
| `frontend/src/app/(main)/page.tsx` | `/` | **Landing Page**: menggabungkan `<HeroSection />`, `<IngredientPricesSection />` (5 bahan live PIHPS), dan `<RecipeInspirationSection />`. |
| `frontend/src/app/(main)/ingredient-prices/page.tsx` | `/ingredient-prices` | Halaman daftar harga bahan pangan PIHPS Jawa Timur; membungkus `<IngredientPricesCatalog />` dengan metadata halaman. |
| `frontend/src/app/(main)/ingredient-prices/[ingredientId]/page.tsx` | `/ingredient-prices/:ingredientId` | Halaman detail riwayat harga 1 komoditas (grafik tren 7/30/90 hari, statistik, resep terkait); membungkus `<IngredientPriceDetailView />` di dalam `<Suspense>`. |
| `frontend/src/app/(main)/recipes/page.tsx` | `/recipes` | Halaman **Rekomendasi & Jelajah Resep** berbasis budget + popup **Atur Budget Masakmu**; membungkus `<RecipesCatalog />` di dalam `<Suspense>`. |
| `frontend/src/app/(main)/recipes/[recipeId]/page.tsx` | `/recipes/:recipeId` | Halaman **Detail Resep**: menampilkan rincian bahan, kalkulasi harga PIHPS per porsi & wilayah, langkah memasak, dan tombol Simpan Resep; membungkus `<RecipeDetailView />` di dalam `<Suspense>`. |
| `frontend/src/app/(main)/saved-recipes/page.tsx` | `/saved-recipes` | Halaman **Resep Tersimpan** khusus user login; membungkus `<SavedRecipesCatalog />` di dalam `<Suspense>`. |
| `frontend/src/app/(main)/terms/page.tsx` | `/terms` | Halaman penuh **Syarat & Ketentuan BudgetIN** yang dapat diakses dari footer maupun form registrasi. |
| `frontend/src/app/(auth)/layout.tsx` | Layout `(auth)` | Layout bersih tanpa Navbar/Footer untuk alur autentikasi full-screen. |
| `frontend/src/app/(auth)/login/page.tsx` | `/login` | Halaman Masuk Akun: menggabungkan `<AuthSplitLayout>` (panel branding gelap) dengan `<LoginForm />`. |
| `frontend/src/app/(auth)/register/page.tsx` | `/register` | Halaman Daftar Akun: menggabungkan `<AuthSplitLayout>` (panel branding oranye) dengan `<RegisterForm />`. |

### 2.4 Komponen UI Dasar (`frontend/src/components/ui/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `BrandLogo.tsx` | Logo teks & ikon merek **BudgetIN** yang juga berfungsi sebagai `<Link href="/">`. |
| `Button.tsx` | Komponen tombol serbaguna dengan varian (`primary`, `outline`, `dark`, `ghost`) dan ukuran (`sm`, `md`, `lg`); otomatis merender `<Link>` jika diberi prop `href`. |
| `Container.tsx` | Wrapper lebar konten maksimal (`max-w-[1280px]`) dengan padding horizontal responsif agar tata letak sejajar di semua halaman. |
| `FormField.tsx` | Wrapper field formulir standar: label, penanda wajib (`*`), slot input, dan pesan error aksesibel (`role="alert"`). |
| `TextInput.tsx` | Input teks/email standar dengan gaya fokus konsisten dan indikator border merah saat error. |
| `PasswordInput.tsx` | Input password dengan tombol toggle *show/hide* (ikon mata). |
| `SelectInput.tsx` | Dropdown `<select>` kustom dengan ikon kiri opsional (misal pin lokasi) dan ikon panah bawah. |
| `Icons.tsx` | Kumpulan ikon SVG inline ringan tanpa library eksternal (`ArrowRightIcon`, `ArrowLeftIcon`, `BookmarkIcon`, `CheckIcon`, `MenuIcon`, `CloseIcon`, `EyeIcon`, `EyeOffIcon`, `ChevronDownIcon`, `ChevronLeftIcon`, `ChevronRightIcon`, `MapPinIcon`, `SearchIcon`, `ClockIcon`, `UsersIcon`, `SparkleIcon`, `UserIcon`, `TrendUpIcon`, `TrendDownIcon`). |
| `index.ts` | Barrel file yang mengekspor ulang seluruh komponen UI agar mudah di-import dari `@/components/ui`. |

### 2.5 Komponen Layout Global (`frontend/src/components/layout/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `Navbar.tsx` | Bilah navigasi atas sticky 1 baris: Logo kiri, `<NavLinks />` tengah (dibungkus `<Suspense>`), `<AccountMenu />` & `<MobileMenu />` kanan. |
| `NavLinks.tsx` | Daftar tautan navigasi (`Home`, `Ingredient Prices`, `Recipes`) dengan deteksi halaman aktif via `usePathname()`; otomatis menambah link **`Saved Recipes`** ketika user sedang login. |
| `AccountMenu.tsx` | Tombol profil kanan atas: mengarah ke `/login` saat tamu, atau menampilkan avatar inisial + dropdown berisi profil, link **`Resep Tersimpan`**, dan tombol **`Keluar Akun`** saat login. |
| `MobileMenu.tsx` | Drawer navigasi responsif untuk layar mobile (`< md`) berisi daftar link navigasi serta tombol Masuk/Daftar atau info akun + Keluar. |
| `Footer.tsx` | Footer situs 3 kolom (identitas BudgetIN + kolom Navigasi + kolom Bantuan/Syarat & Ketentuan) dan copyright. |
| `index.ts` | Barrel file ekspor komponen layout. |

### 2.6 Komponen Autentikasi & Legal (`frontend/src/components/auth/`, `legal/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `auth/AuthProvider.tsx` | React Context global autentikasi: memanggil `GET /api/v1/auth/me` saat aplikasi dimuat untuk memulihkan sesi cookie `HttpOnly`, menyimpan `user`, `isLoading`, `setUser`, dan fungsi `logout()`. |
| `auth/AuthSplitLayout.tsx` | Kerangka 2 kolom responsif (panel visual kiri + kartu form kanan) untuk halaman Login & Register. |
| `auth/AuthBrandPanel.tsx` | Panel sisi kiri pada halaman auth berisi tagline dan ilustrasi. |
| `auth/AuthCard.tsx` | Kartu putih pembungkus form autentikasi beserta judul dan subjudul. |
| `auth/AuthFooter.tsx` | Tautan bawah kartu auth (berpindah antara Login ↔ Register dan kembali ke Beranda). |
| `auth/LoginForm.tsx` | Formulir Login: validasi `loginSchema` (Zod v4), opsi "Ingat saya" (`remember_me`), memanggil `POST /api/v1/auth/login`, dan memperbarui state `AuthProvider`. |
| `auth/RegisterForm.tsx` | Formulir Daftar Akun: validasi `registerSchema`, dropdown **Wilayah / Kota Jawa Timur** live dari `/api/v1/regions?province=Jawa+Timur`, checkbox persetujuan yang membuka `<TermsModal />`, memanggil `POST /api/v1/auth/register`, dan menyimpan preferensi wilayah di `localStorage`. |
| `auth/index.ts` | Barrel file komponen auth dan hook `useAuth`. |
| `legal/TermsContent.tsx` | Isi lengkap poin-poin Syarat & Ketentuan BudgetIN yang dipakai ulang di halaman `/terms` maupun di dalam modal. |
| `legal/TermsModal.tsx` | Dialog modal yang memungkinkan user membaca dan menyetujui Syarat & Ketentuan langsung dari form Register tanpa pindah halaman. |
| `legal/index.ts` | Barrel file komponen legal. |

### 2.7 Komponen Landing Page (`frontend/src/components/landing/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `HeroSection.tsx` | Bagian hero atas Landing Page yang menggabungkan `<HeroContent />` dan `<HeroRecipeCarousel />`. |
| `HeroContent.tsx` | Headline utama ("Ready to cook something?"), deskripsi singkat, dan tombol CTA **`Let's Cook →`** menuju `/recipes`. |
| `HeroRecipeCarousel.tsx` | Carousel kartu resep unggulan di sisi kanan hero dengan tombol navigasi kiri/kanan. |
| `IngredientPricesSection.tsx` | Strip 5 bahan pangan utama di Landing Page yang memanggil `fetchLatestPrices({ region: "Surabaya" })` secara live dari PIHPS (disertai fallback saat backend offline) dan menautkan tiap kartu ke halaman detail harga `/ingredient-prices/[ingredientId]`. |
| `IngredientPriceCard.tsx` | Kartu ringkas 1 bahan pangan pada strip beranda (ikon, nama, satuan, harga Rupiah). |
| `RecipeInspirationSection.tsx` | Seksi "Inspirasi Menu Hemat Hari Ini" di Landing Page dengan filter tab (`Semua`, `Di bawah Rp 25rb`, `Rp 25rb - Rp 50rb`, `Cepat Masak`). |
| `RecipeFilterTabs.tsx` | Tombol tab filter horizontal untuk `RecipeInspirationSection`. |
| `RecipeCard.tsx` | Kartu resep inspirasi pada Landing Page yang mengarah ke `/recipes`. |
| `index.ts` | Barrel file komponen landing. |

### 2.8 Komponen Harga Bahan Pangan (`frontend/src/components/prices/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `IngredientPricesCatalog.tsx` | Orkestrator utama `/ingredient-prices`: memuat daftar wilayah PIHPS Jawa Timur & snapshot harga terbaru secara paralel, mengelola filter wilayah (default Surabaya), pencarian, kategori dinamis, sorting, pagination, dan tombol **Sync Harga PIHPS** (khusus role `admin`). |
| `PricesPageHeader.tsx` | Header halaman harga: judul, dropdown pemilih wilayah Jawa Timur, badge tanggal update terbaru, dan tombol trigger sync untuk admin. |
| `PricesFilterBar.tsx` | Bilah filter berisi input pencarian bahan, dropdown kategori, dan dropdown urutan harga/nama. |
| `IngredientPricesTable.tsx` | Tabel daftar harga bahan pangan (nama, kategori, wilayah, harga/satuan, sumber, dan link **Lihat Detail →** ke `/ingredient-prices/[ingredientId]`). |
| `PriceSourceBadge.tsx` | Badge kecil penanda sumber data (`PIHPS Bank Indonesia`). |
| `PricesPagination.tsx` | Komponen navigasi halaman (*pagination*) dengan pemotongan elipsis (`…`) otomatis untuk banyak halaman dan label item dinamis (`bahan pangan` / `resep`). |
| `IngredientPriceDetailView.tsx` | Orkestrator halaman `/ingredient-prices/[ingredientId]`: mengambil riwayat 90 hari sekali lalu memotongnya di memori secara instan untuk tab `7 Hari`, `1 Bulan`, dan `3 Bulan`, sekaligus mengambil resep terkait yang memakai bahan tersebut. |
| `PriceDetailHeader.tsx` | Header halaman detail harga: tombol kembali, nama bahan, dropdown ganti wilayah Jawa Timur, harga hari ini, dan selisih perubahan harian. |
| `PriceTrendChart.tsx` | Grafik garis + area SVG responsif untuk menampilkan tren perubahan harga harian lengkap dengan tab periode (`7 Hari`, `1 Bulan`, `3 Bulan`) dan tooltip titik data. |
| `PriceStatsGrid.tsx` | Grid 4 kartu ringkasan statistik periode aktif: Harga Tertinggi, Harga Terendah, Rata-rata Periode, dan Persentase Perubahan. |
| `RelatedRecipesCard.tsx` | Kartu samping pada halaman detail harga yang menampilkan daftar resep hemat berbahan komoditas tersebut beserta tautan langsung ke `/recipes/[recipeId]`. |
| `index.ts` | Barrel file komponen harga bahan pangan. |

### 2.9 Komponen Resep, Planner & Resep Tersimpan (`frontend/src/components/recipes/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `RecipesCatalog.tsx` | Orkestrator halaman `/recipes`: membaca rencana budget dari session cookie (`useSyncExternalStore`), **otomatis membuka `BudgetPlannerModal`** bila user belum memilih budget, memanggil `/api/v1/recipes/recommend` setelah budget diatur, mengelola sidebar filter, pencarian, sort, chip filter aktif, pagination, dan aksi bookmark 1 klik saat login. |
| `BudgetPlannerModal.tsx` | Popup **"Atur Budget Masakmu"**: input nominal Rupiah + preset (`25rb`/`50rb`/`75rb`/`100rb`), toggle porsi (`1–2`, `3–4`, `5+ Porsi`), dropdown **Wilayah Belanja (Jawa Timur)** live dari PIHPS, preferensi opsional (`Tanpa Daging`, `Tanpa Pedas`, `Cepat Dimasak`, `Ramah Anak`), serta validasi Zod. |
| `RecipeFilterSidebar.tsx` | Sidebar kiri **"Filter Makanan"** (collapsible di mobile) dengan checkbox `Jenis Masakan`, `Profil Rasa`, `Bahan Utama`, dan tombol `Reset`. |
| `RecipeCatalogCard.tsx` | Kartu 1 resep di katalog: thumbnail, durasi, porsi, judul & tombol `Details` (link ke `/recipes/[recipeId]`), estimasi biaya PIHPS asli, badge hijau `Hemat Rp ...`, dan tombol bookmark (khusus saat user login). |
| `RecipeDetailView.tsx` | Tampilan penuh halaman `/recipes/[recipeId]`: memanggil `GET /api/v1/recipes/{id}`, memungkinkan ubah porsi & wilayah Jawa Timur secara live, menampilkan perbandingan hemat/lebih terhadap budget sesi, tabel rincian bahan (bahan PIHPS bisa diklik langsung ke grafik harganya), langkah memasak bernomor, serta tombol **Simpan Resep / Perbarui Porsi Tersimpan**. |
| `SavedRecipesCatalog.tsx` | Tampilan penuh halaman `/saved-recipes`: gate login bila belum masuk, pemilih wilayah Jawa Timur di header, pencarian resep tersimpan, serta kartu resep dengan **kontrol porsi masing-masing kartu** (`1–2`, `3–4`, `5+`) yang memanggil `PATCH /api/v1/favorites/{recipe_id}` dan langsung menghitung ulang estimasi biaya kartu tersebut. |
| `index.ts` | Barrel file ekspor semua komponen resep. |

### 2.10 Data, Utility, API Client, Skema Zod & Tipe (`frontend/src/data/`, `lib/`, `types/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `frontend/src/data/auth.mock.ts` | Teks copy halaman Login/Register serta daftar fallback 10 wilayah PIHPS Jawa Timur bila backend belum merespons. |
| `frontend/src/data/landing.mock.ts` | Daftar `NAV_LINKS`, teks Hero, data inspirasi resep beranda, fallback 5 bahan pangan, dan kolom tautan Footer. |
| `frontend/src/data/legal.mock.ts` | Data teks pasal-pasal Syarat & Ketentuan BudgetIN. |
| `frontend/src/lib/cn.ts` | Helper kecil penggabung class CSS kondisional (menghilangkan nilai falsy). |
| `frontend/src/lib/format.ts` | Kumpulan formatter konsisten lokal Indonesia: `formatRupiah`, `formatDuration`, `formatServings`, `formatShortDate`, `formatChartDate`. |
| `frontend/src/lib/routes.ts` | Konstanta terpusat seluruh route (`ROUTES`) serta builder URL aman (`buildPriceDetailPath`, `buildRecipesPath`, `buildRecipeDetailPath`). |
| `frontend/src/lib/storage.ts` | Penyimpanan sisi browser: `localStorage` untuk preferensi wilayah (`budgetin:preferred_region`) dan **session cookie** (`budgetin_budget_plan`) kompatibel `useSyncExternalStore` untuk rencana budget per sesi. |
| `frontend/src/lib/recipe-filters.ts` | Logika pure function pencocokan filter resep (`matchesRecipeFilters` untuk preferensi + jenis masakan + profil rasa + bahan utama), label rentang porsi (`formatServingsRangeLabel`), dan pemilih ilustrasi thumbnail (`resolveRecipeThumbnail`). |
| `frontend/src/lib/api/auth.ts` | Client HTTP autentikasi (`loginUser`, `registerUser`, `fetchCurrentUser`, `logoutUser`) dan kelas `ApiError`; selalu mengirim `credentials: "include"`. |
| `frontend/src/lib/api/prices.ts` | Client HTTP wilayah & harga (`fetchRegions` dengan filter ketat `province="Jawa Timur"`, `fetchLatestPrices`, `fetchPriceHistory`, `triggerPriceSync`, `isLiveScrapedPrice`). |
| `frontend/src/lib/api/recipes.ts` | Client HTTP resep & favorit (`fetchRecommendedRecipes`, `fetchRecipeDetail`, `fetchSavedRecipes`, `fetchFavoriteRecipeIds`, `addFavoriteRecipe`, `updateFavoriteServings`, `removeFavoriteRecipe`). |
| `frontend/src/lib/schemas/validation.ts` | Helper `extractFieldErrors` untuk mengubah `ZodError` menjadi peta error per field form. |
| `frontend/src/lib/schemas/auth.schema.ts` | Skema Zod v4 untuk validasi form Login, Register, serta respons `/auth/login`, `/auth/register`, dan `/auth/me`. |
| `frontend/src/lib/schemas/prices.schema.ts` | Skema Zod v4 untuk memvalidasi respons JSON wilayah, harga terbaru, riwayat harga, dan hasil sync dari backend Go. |
| `frontend/src/lib/schemas/recipes.schema.ts` | Skema Zod v4 untuk rekomendasi resep, detail resep + bahan, form `BudgetPlannerModal`, dan daftar resep favorit (`saved_servings`). |
| `frontend/src/lib/schemas/index.ts` | Barrel file ekspor seluruh skema & tipe inferensi Zod. |
| `frontend/src/types/auth.ts` | Interface TypeScript khusus tampilan panel auth dan opsi wilayah. |
| `frontend/src/types/landing.ts` | Interface TypeScript untuk data Hero, NavLink, Footer, dan kartu Landing Page. |
| `frontend/src/types/legal.ts` | Interface TypeScript untuk seksi Syarat & Ketentuan. |
| `frontend/src/types/prices.ts` | Konstanta dan tipe sorting, pagination (`ITEMS_PER_PAGE`), serta opsi periode grafik (`7`/`30`/`90` hari). |
| `frontend/src/types/recipes.ts` | Konstanta preset budget (`25k`–`100k`), preset porsi (`1–2`, `3–4`, `5+`), opsi preferensi, opsi filter sidebar, urutan resep, dan tipe `BudgetPlanState`. |

---

## 3. Backend (`backend/`)

### 3.1 Konfigurasi, Docker & Entrypoint (`backend/`, `backend/cmd/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `backend/go.mod` & `go.sum` | Definisi modul `budgetin/backend` beserta daftar dan checksum dependensi Go (`chi`, `pgx/v5`, `jwt/v5`, `bcrypt`, `validator`, `errgroup`, `godotenv`). |
| `backend/sqlc.yaml` | Konfigurasi `sqlc` untuk memetakan file `queries.sql` di tiap `concepts/` dan `auth/` menjadi kode Go type-safe di folder `db/`. |
| `backend/.golangci.yml` | Konfigurasi linter Go (`golangci-lint`) untuk menjaga kualitas kode backend. |
| `backend/.env` | Variabel environment lokal backend (`DATABASE_URL` Neon PostgreSQL, `JWT_SECRET`, `PORT`, `ENV`, `FRONTEND_ORIGIN`, `PRICE_ENGINE_URL`) — **tidak boleh di-commit**. |
| `backend/Dockerfile` | Multi-stage build container produksi: mengompilasi binary statis `./cmd/api` di `golang:1.26-alpine` lalu menyalinnya ke image ringan `alpine:3.21` (port `8080`). |
| `backend/.dockerignore` | Mengecualikan file tidak perlu (`.env`, git, dll.) dari build context Docker. |
| `backend/cmd/api/main.go` | Entrypoint server HTTP API utama: memuat `.env`, membuat `pgxpool` ke Neon PostgreSQL, menjalankan `pool.Ping`, mendaftarkan `api.NewRouter(pool)`, dan menyalakan server di `PORT` (default `:8080`). |
| `backend/cmd/seed/main.go` | Program CLI untuk sinkronisasi data PIHPS ke Neon DB: mendukung mode snapshot harian (`go run ./cmd/seed`) maupun backfill riwayat hingga 90 hari (`go run ./cmd/seed -days 90 -province "Jawa Timur"`). |
| `backend/cmd/import-recipes/main.go` | Program CLI untuk mengimpor resep dari dataset CSV (`Indonesian_Food_Recipes.csv`), memecah daftar bahan lewat `recipe_parser.go`, mencocokkan ke komoditas PIHPS, dan menyimpannya ke Neon DB. |

### 3.2 Migrasi Database (`backend/migrations/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `00001_init_schema.sql` | Migrasi awal seluruh skema tabel: `users`, `ingredients`, `recipes`, `recipe_ingredients`, `recipe_categories`, `recipe_category_mapping`, `user_favorite_recipes`, `regions`, `data_sources`, dan `price_observations`. |
| `00002_price_sync_constraints.sql` | Menambah kolom `ingredients.external_code`, unique constraints agar proses re-sync PIHPS bersifat idempoten (tidak duplikat), dan index pencarian cepat pada `price_observations` & `regions`. |
| `00003_recipe_extensions.sql` | Menambah kolom `cook_time_minutes` dan `steps` pada tabel `recipes`, unique constraint `external_recipe_id` dan nama kategori, serta index untuk kalkulasi harga resep. |
| `00004_favorite_servings.sql` | Menambah kolom `saved_servings INT NOT NULL DEFAULT 2` pada `user_favorite_recipes` agar tiap resep tersimpan dapat menyimpan jumlah porsi berbeda-beda. |

### 3.3 Lapisan HTTP API & Middleware (`backend/internal/api/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `router.go` | Merakit seluruh service, sync, handler, middleware (`RequestID`, `RealIP`, `Logger`, `Recoverer`, `Timeout`, `CORSMiddleware`), goroutine `WarmCache()` saat startup, endpoint `/healthz`, dan seluruh route `/api/v1/*`. |
| `cors.go` | Middleware CORS berbasis env `FRONTEND_ORIGIN` dengan `Access-Control-Allow-Credentials: true` (mendukung cookie auth lintas origin). |
| `cors_test.go` | Unit test untuk memastikan preflight `OPTIONS` dan header CORS bekerja sesuai origin yang diizinkan. |
| `auth_handler.go` | Handler `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, penerbitan cookie `HttpOnly` `session_token`, serta middleware `RequireAuth` dan `RequireRole`. |
| `auth_live_test.go` | Tes integrasi live terhadap Neon DB untuk alur register → login → `/me` → logout (dijalankan dengan `RUN_LIVE_DB_TEST=1`). |
| `ingredient_handler.go` | Handler CRUD master bahan pangan (`GET/POST /ingredients`, `GET/PUT/DELETE /ingredients/{id}`) dengan proteksi role `admin`/`contributor`. |
| `price_handler.go` | Handler `GET /regions` (default ketat `province=Jawa Timur`), `GET /prices/latest`, `GET /prices/history` (validasi `days` 1–90), dan `POST /prices/sync` (khusus `admin`). |
| `price_live_test.go` | Smoke test live ke Neon DB untuk memverifikasi `/regions`, `/prices/latest`, `/prices/history`, `/categories`, dan `/recipes/recommend`. |
| `recipe_handler.go` | Handler `GET /categories`, `GET /recipes/recommend` (filter budget, porsi, wilayah, pencarian, sort, limit), dan `GET /recipes/{id}` (detail & rincian harga bahan). |
| `favorite_handler.go` | Handler terproteksi auth untuk `GET /favorites`, `POST /favorites/{recipe_id}` (simpan beserta `servings`), `PATCH /favorites/{recipe_id}` (ubah `saved_servings` per resep), dan `DELETE /favorites/{recipe_id}`. |

### 3.4 Modul Autentikasi (`backend/internal/auth/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `service.go` | Logika inti autentikasi: hashing & verifikasi password dengan `bcrypt`, penandatanganan & validasi token JWT (`HS256`), normalisasi email, serta lookup profil user. |
| `queries.sql` | Query SQL untuk `CreateUser`, `GetUserByEmail`, dan `GetUserByID`. |
| `db/db.go`, `db/models.go`, `db/queries.sql.go` | Kode akses database yang di-generate oleh `sqlc` dari `queries.sql`. |

### 3.5 Modul Domain / Concepts (`backend/internal/concepts/`)

Setiap sub-folder concept mengikuti pola seragam: `queries.sql` (sumber SQL), `db/{db,models,queries.sql}.go` (kode generate `sqlc`), dan `service.go` (business logic + validasi UUID/error domain).

| Folder Concept | Fungsi Rinci |
| :--- | :--- |
| `concepts/category/` | Mengelola tabel `recipe_categories` dan `recipe_category_mapping` (upsert kategori, assign kategori ke resep, ambil seluruh mapping untuk cache katalog). |
| `concepts/datasource/` | Mengelola tabel `data_sources` (mencatat sumber data resmi seperti `PIHPS Bank Indonesia` beserta URL dan disclaimer). |
| `concepts/favorite/` | Mengelola tabel `user_favorite_recipes`: `Add` (upsert dengan `saved_servings`), `UpdateServings`, `Remove`, `ListByUser`, dan `IsFavorite`. |
| `concepts/ingredient/` | Mengelola master bahan pangan di tabel `ingredients` (CRUD, pencarian, dan `UpsertByExternalCode` untuk kode PIHPS `com_*`). |
| `concepts/priceobservation/` | Mengelola data observasi harga di tabel `price_observations`: `Upsert`, `BulkUpsert` (deduplikasi + batch PostgreSQL `UNNEST` hingga 1.000 baris per query), `ListLatest` (`DISTINCT ON`), `ListHistory`, beserta unit test di `service_test.go`. |
| `concepts/recipe/` | Mengelola tabel `recipes` dan `recipe_ingredients` (upsert resep berdasarkan `external_recipe_id`, simpan/ganti daftar bahan resep, list resep dan seluruh bahan resep). |
| `concepts/region/` | Mengelola tabel `regions` (hierarki `provinsi` → `kabupaten_kota` via `parent_region_id`, upsert idempoten, lookup berdasarkan ID/level/nama). |

### 3.6 Modul Orkestrasi / Syncs (`backend/internal/syncs/`)

| File | Fungsi Rinci |
| :--- | :--- |
| `price_engine_client.go` | HTTP client menuju agregator PIHPS (`https://harga-pangan.fly.dev`): memanggil `/komoditas`, `/wilayah?provinsi=...`, `/harga/terbaru`, dan `/harga/historis`. |
| `price_engine_client_test.go` | Unit test mock HTTP untuk `PriceEngineClient` serta `TestFilterRegionsByProvince_JawaTimurOnly`. |
| `price_sync.go` | Orkestrasi data harga pangan: `SyncProvinceSnapshot`, `BackfillProvinceHistory` (hingga 90 hari), `ListRegions` (filter ketat per provinsi Jawa Timur), `ListLatestPrices`, `GetPriceHistory` (cache 90 hari di memori + slicing cepat untuk 7/30 hari), dan `WarmCache()`. |
| `recipe_parser.go` | Parser teks bahan resep mentah dari CSV Indonesia: mengekstrak angka/pecahan jumlah, menormalkan satuan (`kg`, `gram`, `ons`, `sdm`, `butir`, `siung`, dll.), mengonversi ke satuan dasar (`kg`/`liter`), serta mengklasifikasikan bahan (`matched` PIHPS vs `pantry_staple` vs `unmatched`). |
| `recipe_parser_test.go` | Unit test untuk `ParseIngredientsField` dan konversi satuan `UnitToKg`. |
| `recipe_budget.go` | Mesin kalkulasi biaya & rekomendasi resep: `ImportCSV`, cache katalog in-memory 10 menit (`loadCatalog` paralel dengan `errgroup` + `WarmCache`), `RecommendRecipes` (skala porsi, hitung estimasi biaya & penghematan terhadap budget), dan `GetRecipeDetail` (rincian harga per bahan). |
| `favorite_sync.go` | Orkestrasi fitur simpan resep: `AddFavorite` (validasi resep + simpan `saved_servings`), `UpdateFavoriteServings`, `RemoveFavorite`, dan `ListUserFavorites` (memanfaatkan `catalogCache` agar bebas N+1 query dan menghitung biaya tiap resep sesuai `saved_servings` masing-masing). |

---

## 4. Ringkasan Alur Data End-to-End

1. **Autentikasi:** `LoginForm` / `RegisterForm` → `lib/api/auth.ts` → `/api/v1/auth/*` (rewrite `next.config.ts`) → `auth_handler.go` → `auth/service.go` → Neon `users` → cookie `HttpOnly` `session_token` dibaca oleh `AuthProvider`.
2. **Harga Bahan & Riwayat 90 Hari:** `IngredientPricesCatalog` / `IngredientPriceDetailView` → `lib/api/prices.ts` → `/api/v1/regions` & `/api/v1/prices/*` → `price_handler.go` → `price_sync.go` (in-memory cache + Neon `price_observations` hasil `cmd/seed`).
3. **Budget Planner, Rekomendasi & Simpan Resep:** `RecipesCatalog` (cek session cookie `storage.ts` → `BudgetPlannerModal`) → `/api/v1/recipes/recommend` → `recipe_handler.go` → `recipe_budget.go` (hitung biaya PIHPS live) → klik `Details` ke `/recipes/[recipeId]` (`RecipeDetailView`) → simpan dengan porsi pilihan ke `/api/v1/favorites/{recipe_id}` → kelola porsi campur di `/saved-recipes` (`SavedRecipesCatalog`).
