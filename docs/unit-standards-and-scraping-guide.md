# Standarisasi Satuan Neon DB & Rekomendasi Sumber Scraping Harga Bahan

Dokumen ini merangkum:
1. **Aturan Standarisasi Satuan di Neon PostgreSQL** (`00005_standardize_ingredient_units.sql`) dan sinkronisasinya dengan parser Go.
2. **Rekomendasi Sumber Data Scraping Harga Bahan Pangan** yang lengkap, memiliki data historis bagus, dan *up-to-date* untuk melengkapi katalog komoditas BudgetIN.

---

## 1. Standarisasi Satuan di Neon PostgreSQL

### Masalah Sebelumnya
- Satuan bahan resep sering bercampur antara alias berbeda (`gram`, `gr`, `g`, `Kg`, `liter`, `L`, `bh`, `bks`) serta satuan yang tidak seragam untuk bahan yang sama — misalnya **laos / lengkuas / jahe / kunyit** kadang tertulis `20 gram`, kadang `2 cm`, kadang `1 ruas jari`.
- Akibatnya, tampilan resep kurang konsisten dan perhitungan konversi biaya rawan meleset.

### Solusi Best Practice: Dual-Layer Canonical Units
Diterapkan melalui migrasi `backend/migrations/00005_standardize_ingredient_units.sql` dan diselaraskan dengan `backend/internal/syncs/recipe_units.go` + `recipe_parser.go`:

1. **Master Table `unit_standards`** menyimpan daftar satuan kanonik resmi beserta dimensi (`mass`, `volume`, `count`, `culinary`, `taste`), label tampilan ID/EN, dan faktor konversi default ke `kg`/`l`:
   - **Berat (Mass):** `kg`, `g` (`ons` otomatis dikonversi ke `g` × 100)
   - **Volume:** `l`, `ml`
   - **Hitungan (Count):** `buah`, `butir`, `siung`, `ikat`, `ekor`, `papan`, `bungkus`
   - **Kuliner (Culinary):** `ruas` (tampilan: `ruas jari`), `batang`, `lembar`, `potong`, `sdm`, `sdt`, `gelas`
   - **Sesuai Selera (Taste):** `secukupnya`
2. **Aturan Konsistensi per Kelompok Bahan (Serentak di DB & Parser Go):**
   - **Rempah rimpang** (`laos`, `lengkuas`, `jahe`, `kunyit`, `kencur`, `temulawak` — kecuali bubuk/daun) **wajib `ruas`**:
     - Input `1 ruas jari laos` → `1 ruas`
     - Input `30 gram lengkuas` → otomatis dikonversi `2 ruas` (`1 ruas ≈ 15 g`)
     - Input `4 cm jahe` → otomatis dikonversi `2 ruas` (`1 ruas ≈ 2 cm`)
   - **Daun aromatik** (`daun salam`, `daun jeruk`, `daun pandan`, `daun kunyit`) → **wajib `lembar`**.
   - **Batang aromatik** (`serai`, `sereh`) → **wajib `batang`**.
3. **Database Enforcement:**
   - `FOREIGN KEY` pada `ingredients.base_unit`, `price_observations.price_unit`, dan `recipe_ingredients.unit` ke `unit_standards(code)`.
   - `CHECK (quantity > 0)` dan `CHECK (price_quantity > 0)`.
   - `BEFORE INSERT OR UPDATE` trigger di ketiga tabel agar data baru (dari scraper maupun import resep) otomatis ternormalisasi sebelum masuk ke Neon DB.

> **Cara menerapkan ke Neon DB:** Jalankan migrasi `backend/migrations/00005_standardize_ingredient_units.sql` dengan Goose atau eksekusi langsung di Neon SQL Editor (script bersifat idempoten).

---

## 2. Rekomendasi Sumber Scraping Harga Bahan Pangan (Lengkap, Historis & Up-to-Date)

Saat ini BudgetIN sudah memakai **PIHPS Bank Indonesia** (via `budgetin-price-engine`) dan **SISKAPERBAPO Jawa Timur**. Kedua sumber ini sangat kuat untuk komoditas strategis (beras, ayam, daging sapi, telur, bawang, cabai, minyak, gula), tetapi belum mencakup semua bumbu dapur/sayuran harian (seperti laos, kunyit, daun salam, kangkung, bayam, tempe/tahu di semua kota, kecap, santan).

Berikut rekomendasi sumber data berlapis (**Tier 1 → Tier 3**) yang paling cocok di Indonesia:

### Tier 1 — Data Resmi Pemerintah (Historis Harian Sangat Bagus, Gratis & Stabil)
1. **Panel Harga Pangan — Badan Pangan Nasional (Bapanas)**
   - **URL:** `https://panelharga.badanpangan.go.id` (memiliki endpoint JSON REST internal `/api/front/harga-pangan-informasi` & `/api/front/harga-pangan-tabel`)
   - **Kelebihan:** Data **harian** resmi seluruh provinsi & kabupaten/kota di Indonesia (termasuk semua 38 kab/kota Jawa Timur), punya **historis panjang (bulanan hingga tahunan)**, mencakup 20+ komoditas strategis termasuk **ikan kembung, ikan tongkol, ikan bandeng, kedelai, jagung, tepung terigu, garam konsumsi**.
   - **Cocok untuk:** Melengkapi historis 90 hari+ & statistik Peak/Low dengan keandalan sangat tinggi.

2. **SISKAPERBAPO Provinsi Jawa Timur (Perluas Daftar Komoditas yang Di-scrape)**
   - **URL:** `https://siskaperbapo.jatimprov.go.id`
   - **Kelebihan:** BudgetIN sudah punya `siskaperbapo_client.go`, dan portal ini sebenarnya memuat **40+ komoditas** khusus Jawa Timur termasuk **sayuran (tomat, kentang, wortel, kol/kubis, buncis), kacang tanah, kacang hijau, ikan teri, ikan asin, tempe, tahu, garam beryodium, susu, mie instan** — lengkap per pasar & per kabupaten/kota serta historis harian!
   - **Saran cepat:** Tambahkan ID komoditas sayur, bumbu, dan lauk tambahan yang belum masuk di `siskaperbapo_client.go` karena infrastrukturnya sudah siap pakai.

3. **SP2KP Kementerian Perdagangan (Kemendag)**
   - **URL:** `https://sp2kp.kemendag.go.id`
   - **Kelebihan:** Data harga pasar rakyat nasional harian dengan cakupan komoditas lebih luas dari PIHPS (mencakup tempe, tahu, udang, ikan segar, tepung, kedelai, kacang-kacangan) dan memiliki API JSON untuk grafik historis.

4. **Info Pangan Jakarta (`infopangan.jakarta.go.id`)** *(opsional untuk pembanding/ekspansi Jabodetabek)*
   - **Kelebihan:** Memiliki API JSON publik yang sangat bersih dan cepat, mencakup 45+ komoditas (termasuk kentang, tomat, jeruk, semangka, ikan bandeng, ikan lele, udang, garam) dengan riwayat harian per pasar.

### Tier 2 — E-Grocer / Retail Modern (Solusi Terbaik untuk Bumbu Dapur & Sayur Harian Non-Pemerintah)
Portal pemerintah **tidak mencatat** harga rempah kecil seperti **laos/lengkuas, jahe, kunyit, kencur, serai, daun salam, daun jeruk, kangkung, bayam, tauge, kecap manis, santan instan, sosis, bakso**. Untuk melengkapi bahan-bahan ini:

1. **Segari (`segari.id`) / Astro (`astronauts.id`) / Sayurbox (`sayurbox.com`)**
   - **Kelebihan:** Katalog sangat lengkap untuk sayur segar, rempah rimpang (laos, jahe, kunyit per pack/100g/250g), daun aromatik (daun salam, serai per ikat/pack), tahu, tempe, dan protein segar. Harganya diperbarui setiap hari dan mencerminkan harga belanja rumahan nyata.
   - **Catatan historis:** E-grocer tidak menyediakan API historis, jadi jalankan **cron job harian 1x/hari** (mis. pukul 06:00 WIB) yang menyimpan snapshot ke `price_observations` → dalam 30–90 hari otomatis terbentuk grafik tren & Peak/Low sendiri di Neon DB!

2. **KlikIndomaret (`klikindomaret.com`) / Alfagift**
   - **Kelebihan:** Terbaik untuk **bahan kemasan / pantry** yang sering muncul di resep (kecap manis, saus tiram, santan Kara 65ml, kaldu bubuk, minyak goreng kemasan, tepung bumbu, mie, kornet).

### Tier 3 — Arsitektur Gabungan yang Disarankan untuk BudgetIN
- **Cron Harian (06:00 WIB):**
  1. Sync **PIHPS BI + Bapanas** → komoditas strategis + historis panjang.
  2. Sync **SISKAPERBAPO Jatim (full 40+ komoditas)** → sayur & lauk utama seluruh kab/kota Jawa Timur.
  3. Sync **1 sumber E-Grocer (mis. Segari / KlikIndomaret)** → rempah rimpang (`laos`, `jahe`, `kunyit`, `serai`, `daun salam`) dan bahan kemasan, dengan `source_type = 'egrocer_scraper'` dan konversi ke `unit_standards`.
- Dengan kombinasi 3 lapis ini, rasio `matched_ingredients` pada resep bisa naik dari ~40–50% menjadi **>85–95%**, membuat estimasi budget masak jauh lebih akurat!
