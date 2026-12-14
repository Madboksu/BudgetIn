# Panduan Fitur Multi-Layar (Duplicate & Extended Screen) — BudgetIN

Dokumen ini menjelaskan fitur **Duplicate Layar (Mirror)** dan **Extended Layar (Layar Kedua)** di aplikasi web BudgetIN serta cara melakukan testing (otomatis dan manual).

---

## 1. Ringkasan Fitur

Fitur multi-layar dapat diakses melalui ikon **Monitor** di Navbar kanan atas (`DisplayModeMenu`).

### A. Mode Duplicate Layar (Mirror)
- Membuka jendela kedua yang menampilkan **halaman yang sama** dengan layar utama (`?screenMode=duplicate&screenSession=<id>`).
- **Sinkronisasi Real-Time (`BroadcastChannel`)**:
  - Ketika pengguna berpindah halaman di layar utama, layar kedua otomatis ikut berpindah.
  - Ketika layar utama di-scroll, posisi scroll layar kedua ikut tersinkron secara proporsional.
  - Perubahan **Tema (Light/Dark)** dan **Bahasa (ID/EN)** otomatis tersinkron antar jendela melalui `localStorage`.
- Cocok untuk presentasi/demo di proyektor atau layar kedua agar audiens melihat tampilan yang sama persis.

### B. Mode Extended Layar (Layar Kedua)
- Membuka jendela kedua dengan **halaman pelengkap yang berbeda** (`?screenMode=extended&screenSession=<id>`).
  - Contoh: jika layar utama sedang di `/recipes`, layar kedua otomatis membuka `/ingredient-prices` (dan sebaliknya).
- Layar kedua dapat dinavigasi secara independen tanpa memengaruhi layar utama.
- Dari menu **Mode Tampilan Layar** di layar utama, pengguna dapat mengirim halaman tertentu (**Beranda**, **Resep**, **Harga Bahan**, **Tersimpan**) langsung ke layar kedua.
- Jika browser mendukung **Window Management API** (`window.getScreenDetails`) dan pengguna terhubung ke 2 monitor, aplikasi akan mencoba memposisikan jendela kedua ke monitor eksternal secara otomatis.

### C. Kontrol & Status di Layar Kedua
- Jendela kedua menampilkan banner status di bagian atas (`Mode Duplicate` / `Mode Extended`).
- Pengguna bisa berpindah langsung antara mode **Duplicate ↔ Extended** atau klik **Keluar Mode Layar** / **Putuskan Layar Kedua** untuk mengakhiri sesi.

---

## 2. Arsitektur File

| File | Fungsi |
| :--- | :--- |
| `frontend/src/lib/multi-screen.ts` | Pure helpers untuk parsing query, membangun URL layar kedua, window features, dan validasi pesan `BroadcastChannel`. |
| `frontend/src/components/preferences/MultiScreenProvider.tsx` | Context provider pengelola state multi-layar, sinkronisasi real-time (`NAVIGATE`, `SCROLL`, `MODE_CHANGE`, `CLOSE`), dan banner layar kedua. |
| `frontend/src/components/preferences/DisplayModeMenu.tsx` | Tombol ikon monitor + menu popover di Navbar untuk memilih Duplicate/Extended, kirim halaman, dan memutus koneksi. |
| `frontend/src/lib/__tests__/multi-screen.test.ts` | Unit test Vitest untuk seluruh helper multi-screen. |
| `frontend/e2e/multi-screen.spec.ts` | Automated E2E test Playwright untuk alur Duplicate & Extended screen. |

---

## 3. Cara Testing

### A. Automated Testing

1. **Unit Test (Vitest)** — menguji logika URL, query parsing, default extended path, window features, dan validasi pesan:
   ```bash
   cd frontend
   npm run test:unit
   ```

2. **TypeScript Check**:
   ```bash
   cd frontend
   npx tsc --noEmit
   ```

3. **End-to-End Test (Playwright)** — menguji pembukaan jendela popup kedua, sinkronisasi navigasi real-time di mode Duplicate, pengiriman halaman di mode Extended, dan pemutusan koneksi:
   ```bash
   cd frontend
   npx playwright test e2e/multi-screen.spec.ts
   ```
   *(Atau gunakan `npm run test:e2e:ui` untuk melihat kedua jendela secara visual di Playwright UI.)*

---

### B. Manual Testing

#### 1. Persiapan
Jalankan frontend development server:
```bash
cd frontend
npm run dev
```
Buka `http://localhost:3000` di browser (Chrome/Edge/Firefox). Pastikan pop-up untuk `localhost` diizinkan.

#### 2. Skenario Uji Mode Duplicate (1 atau 2 Monitor)
1. Klik ikon **Monitor** di Navbar kanan atas.
2. Pilih **Duplicate Layar (Mirror)**.
3. **Ekspektasi**: Jendela baru terbuka dengan URL mengandung `screenMode=duplicate` dan menampilkan banner biru/hijau *"Mode Duplicate • Tersinkron real-time dengan Layar Utama"*.
4. Posisikan kedua jendela berdampingan (atau seret jendela kedua ke monitor eksternal).
5. Di layar utama, klik menu **Resep** lalu **Harga Bahan**, dan coba scroll halaman ke bawah.
6. **Ekspektasi**: Layar kedua otomatis berpindah halaman dan mengikuti scroll secara real-time.
7. Ubah tema (Light/Dark) di layar utama → layar kedua ikut berubah.
8. Klik ikon **Monitor** → **Putuskan Layar Kedua**.
9. **Ekspektasi**: Jendela kedua otomatis tertutup dan status kembali ke **Layar Tunggal**.

#### 3. Skenario Uji Mode Extended
1. Buka halaman `/recipes` di layar utama.
2. Klik ikon **Monitor** → pilih **Extended Layar (Layar Kedua)**.
3. **Ekspektasi**: Jendela kedua otomatis membuka `/ingredient-prices` dengan banner *"Mode Extended • Layar Kedua (navigasi independen)"*.
4. Di layar utama, pindah ke halaman lain (misal `/saved-recipes`).
5. **Ekspektasi**: Layar kedua **tetap** di `/ingredient-prices` (tidak ikut berubah).
6. Klik ikon **Monitor** di layar utama → di bagian **Kirim Halaman ke Layar Kedua**, klik **Beranda**.
7. **Ekspektasi**: Layar kedua berpindah ke Beranda (`/`), sementara layar utama tetap di halaman sebelumnya.
8. Di banner layar kedua, klik **Pindah ke Duplicate** untuk menguji perpindahan mode langsung.
