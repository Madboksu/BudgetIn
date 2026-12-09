# Panduan Testing API BudgetIn di Apidog

Panduan lengkap langkah demi langkah untuk menguji seluruh **16 endpoint REST API** backend Go BudgetIn menggunakan **Apidog** (termasuk autentikasi berbasis cookie `HttpOnly`, variabel otomatis, positive test, dan negative test).

---

## 1. Persiapan Sebelum Testing

### A. Jalankan Backend Go (Jika Testing Lokal)
Pastikan `backend/.env` sudah berisi `DATABASE_URL` (Neon PostgreSQL), lalu jalankan:

```bash
cd backend
go run ./cmd/api
```

Server akan berjalan di `http://localhost:8080`. Jika menguji server yang sudah di-deploy, ganti `base_url` dengan URL domain backend production kamu (misal `https://budgetin-api.fly.dev`).

### B. Buat Environment di Apidog
1. Buka **Apidog** → buat Project baru (misal **BudgetIn API**).
2. Klik menu **Environments** (pojok kanan atas) → buat Environment **Local Dev**:
   - **Base URL (`default`):** `http://localhost:8080`
3. Tambahkan **Environment Variables** berikut (kosongkan dulu *Current Value*-nya — nanti diisi dari hasil response):

| Variable Name | Initial / Current Value | Fungsi |
| :--- | :--- | :--- |
| `region_id` | *(kosong)* | UUID wilayah (mis. Kota Surabaya) |
| `ingredient_id` | *(kosong)* | UUID komoditas PIHPS (mis. Beras / Bawang Merah) |
| `recipe_id` | *(kosong)* | UUID resep untuk test detail & favorit |

### C. Cara Kerja Autentikasi Cookie (`session_token`) di Apidog
BudgetIn memakai **JWT di dalam `HttpOnly` Cookie** bernama `session_token` (bukan header `Authorization: Bearer`).
- Saat kamu memanggil `POST /api/v1/auth/register` atau `POST /api/v1/auth/login`, server mengirim header `Set-Cookie: session_token=...`.
- **Apidog otomatis menyimpan cookie tersebut di Cookie Manager** dan langsung melampirkannya pada semua request berikutnya ke host yang sama.
- Jika suatu saat mendapat `401 Unauthorized`, klik menu **Cookies** di Apidog dan pastikan `session_token` ada untuk domain `localhost` (dan opsi *Disable Cookies* dalam keadaan nonaktif).

---

## 2. Urutan Pengujian Endpoint (Step-by-Step)

Ikuti urutan di bawah ini agar UUID (`region_id`, `ingredient_id`, `recipe_id`) dan cookie sesi langsung siap dipakai pada langkah berikutnya.

---

### Bagian 1 — Health Check

#### 1. Cek Koneksi Server & Database Neon
- **Method & URL:** `GET /healthz`
- **Auth:** Public
- **Expected Status:** `200 OK`
- **Expected Response:**
  ```json
  {
    "status": "ok",
    "database": "connected"
  }
  ```

---

### Bagian 2 — Autentikasi (Auth & Session Cookie)

#### 2. Register Akun Baru
- **Method & URL:** `POST /api/v1/auth/register`
- **Header:** `Content-Type: application/json`
- **Body (JSON):**
  ```json
  {
    "name": "Tester BudgetIn",
    "email": "tester.apidog@example.com",
    "password": "password123"
  }
  ```
- **Expected Status:** `201 Created` (dan Apidog otomatis menyimpan cookie `session_token`)
- **Negative Test yang Disarankan:**
  - Kirim ulang email yang sama → `409 Conflict` (`email sudah terdaftar...`)
  - Kirim `password` kurang dari 8 karakter → `400 Bad Request`

#### 3. Login Akun
- **Method & URL:** `POST /api/v1/auth/login`
- **Header:** `Content-Type: application/json`
- **Body (JSON):**
  ```json
  {
    "email": "tester.apidog@example.com",
    "password": "password123",
    "remember_me": true
  }
  ```
- **Expected Status:** `200 OK` (cookie `session_token` aktif 7 hari karena `remember_me: true`; jika `false` aktif 24 jam)
- **Negative Test:** password salah → `401 Unauthorized`

#### 4. Cek Profil User yang Sedang Login
- **Method & URL:** `GET /api/v1/auth/me`
- **Auth:** Cookie `session_token` (otomatis dikirim Apidog setelah Login/Register)
- **Expected Status:** `200 OK`
- **Expected Response:**
  ```json
  {
    "user": {
      "id": "...",
      "name": "Tester BudgetIn",
      "email": "tester.apidog@example.com",
      "role": "user"
    }
  }
  ```

#### 5. Logout *(Uji di bagian akhir setelah selesai test endpoint yang butuh login)*
- **Method & URL:** `POST /api/v1/auth/logout`
- **Expected Status:** `200 OK` (`{"message": "logout berhasil"}`)
- **Verifikasi:** panggil `GET /api/v1/auth/me` lagi → harus mengembalikan `401 Unauthorized`.

---

### Bagian 3 — Wilayah & Harga Bahan Pangan (PIHPS Jawa Timur)

#### 6. Daftar Wilayah Jawa Timur
- **Method & URL:** `GET /api/v1/regions`
- **Query Params (opsional):**
  - `province`: `Jawa Timur` *(default otomatis `Jawa Timur`)*
  - `level`: `kabupaten_kota` atau `provinsi`
  - `search`: `Surabaya`
- **Expected Status:** `200 OK`
- **Yang dicek:** `total` = `10` (1 provinsi `Jawa Timur` + 9 kab/kota Jatim dari PIHPS).
- **Tips Apidog (Post-Processor Script):** Tambahkan script ini di tab **Post-processors → Custom Script** untuk otomatis menyimpan UUID Kota Surabaya ke `{{region_id}}`:
  ```javascript
  const res = pm.response.json();
  const sby = (res.data || []).find(r => r.name.includes("Surabaya")) || res.data[0];
  if (sby) pm.environment.set("region_id", sby.id);
  ```

#### 7. Daftar Harga Bahan Terbaru
- **Method & URL:** `GET /api/v1/prices/latest`
- **Query Params (opsional — boleh dikombinasikan):**
  - `region_id`: `{{region_id}}`
  - `region`: `Surabaya` *(alternatif jika tanpa UUID)*
  - `search`: `Beras`
  - `category`: `Beras`
  - `ingredient_id`: `{{ingredient_id}}`
- **Expected Status:** `200 OK`
- **Post-Processor Script (simpan `{{ingredient_id}}` otomatis):**
  ```javascript
  const res = pm.response.json();
  if (res.data && res.data.length > 0) {
    pm.environment.set("ingredient_id", res.data[0].ingredient_id);
  }
  ```

#### 8. Riwayat Harga Bahan (Grafik 7 / 30 / 90 Hari)
- **Method & URL:** `GET /api/v1/prices/history`
- **Query Params:**
  - `ingredient_id`: `{{ingredient_id}}` *(wajib)*
  - `region_id`: `{{region_id}}` *(wajib)*
  - `days`: `30` *(opsional, rentang `1`–`90`, default `30`)*
- **Expected Status:** `200 OK` (mengembalikan `ingredient`, `region`, dan array `history` harian)
- **Negative Test:**
  - Hapus `ingredient_id` → `400 Bad Request`
  - Isi `days=365` → `400 Bad Request` (`parameter days harus berupa angka antara 1 sampai 90`)

#### 9. Trigger Sync Harga PIHPS *(Khusus Admin)*
- **Method & URL:** `POST /api/v1/prices/sync`
- **Auth:** Cookie `session_token` + Role `admin`
- **Header:** `Content-Type: application/json`
- **Body (JSON, opsional):**
  ```json
  {
    "province": "Jawa Timur"
  }
  ```
- **Expected Status:**
  - Jika login sebagai `user` biasa → `403 Forbidden` *(validasi RBAC)*
  - Jika login sebagai `admin` → `200 OK` (mengembalikan `summary` sinkronisasi)

---

### Bagian 4 — Kategori & Rekomendasi Resep

#### 10. Daftar Kategori Resep
- **Method & URL:** `GET /api/v1/categories`
- **Expected Status:** `200 OK` (mengembalikan kategori seperti `Olahan Ayam`, `Olahan Telur`, `Masakan Rumahan`, dll.)

#### 11. Rekomendasi Resep Berdasarkan Budget & Porsi
- **Method & URL:** `GET /api/v1/recipes/recommend`
- **Query Params (semua opsional):**
  - `budget`: `50000` *(0 = tampilkan semua tanpa batas budget)*
  - `servings`: `2` *(rentang `1`–`50`, default `2`)*
  - `region_id`: `{{region_id}}` *(atau pakai `region=Surabaya`)*
  - `search`: `Ayam` *(mencari di nama resep & nama bahan)*
  - `category`: `Olahan Ayam`
  - `sort`: `cheapest` | `most_expensive` | `fastest` | `name`
  - `limit`: `20` *(rentang `1`–`200`, default `50`)*
- **Expected Status:** `200 OK`
- **Post-Processor Script (simpan `{{recipe_id}}` otomatis):**
  ```javascript
  const res = pm.response.json();
  if (res.data && res.data.length > 0) {
    pm.environment.set("recipe_id", res.data[0].id);
  }
  ```
- **Negative Test:** `budget=-1000` atau `servings=100` → `400 Bad Request`

#### 12. Detail Resep & Rincian Biaya per Bahan
- **Method & URL:** `GET /api/v1/recipes/{{recipe_id}}`
- **Query Params (opsional):**
  - `servings`: `4` *(coba ganti `2` vs `4` untuk melihat `scaled_quantity` dan `estimated_cost` ikut naik)*
  - `region_id`: `{{region_id}}`
- **Expected Status:** `200 OK` (mengembalikan `recipe`, `ingredients` lengkap dengan `estimated_price`, dan total `estimated_cost`)
- **Negative Test:** `GET /api/v1/recipes/uuid-tidak-valid` → `400 Bad Request`

---

### Bagian 5 — Resep Tersimpan / Favorit *(Wajib Login)*

> Pastikan kamu sudah menjalankan **Register** atau **Login** sebelum mengetes bagian ini.

#### 13. Simpan Resep dengan Jumlah Porsi Pilihan
- **Method & URL:** `POST /api/v1/favorites/{{recipe_id}}`
- **Auth:** Cookie `session_token`
- **Header:** `Content-Type: application/json`
- **Body (JSON, opsional — default `2` jika kosong):**
  ```json
  {
    "servings": 4
  }
  ```
- **Expected Status:** `201 Created` (mengembalikan `user_id`, `recipe_id`, `saved_servings: 4`, `created_at`)

#### 14. Lihat Daftar Resep Tersimpan
- **Method & URL:** `GET /api/v1/favorites`
- **Auth:** Cookie `session_token`
- **Query Params (opsional):**
  - `region_id`: `{{region_id}}`
  - `servings`: *(kosongkan agar tiap resep memakai `saved_servings` masing-masing!)*
- **Expected Status:** `200 OK`
- **Yang dicek:** tiap item memiliki `saved_servings`, `target_servings`, dan `estimated_cost` yang dihitung sesuai porsi masing-masing resep.

#### 15. Ubah Jumlah Porsi 1 Resep Tersimpan
- **Method & URL:** `PATCH /api/v1/favorites/{{recipe_id}}`
- **Auth:** Cookie `session_token`
- **Query Params (opsional):** `region_id={{region_id}}`
- **Header:** `Content-Type: application/json`
- **Body (JSON):**
  ```json
  {
    "servings": 6
  }
  ```
- **Expected Status:** `200 OK` (mengembalikan item resep dengan `saved_servings: 6` dan `estimated_cost` yang langsung dihitung ulang)
- **Negative Test:** `servings: 0` atau `servings: 99` → `400 Bad Request`

#### 16. Hapus Resep dari Daftar Tersimpan
- **Method & URL:** `DELETE /api/v1/favorites/{{recipe_id}}`
- **Auth:** Cookie `session_token`
- **Expected Status:** `200 OK` (`{"message": "resep dihapus dari favorit"}`)

---

## 3. Cara Menguji Endpoint Khusus Role `admin`

Akun yang dibuat lewat `POST /api/v1/auth/register` otomatis mendapat `role = 'user'`. Untuk menguji endpoint admin (`POST /api/v1/prices/sync`):

1. Promosikan akun tester di **Neon SQL Editor**:
   ```sql
   UPDATE users
   SET role = 'admin'
   WHERE email = 'tester.apidog@example.com';
   ```
2. Jalankan ulang **`POST /api/v1/auth/login`** di Apidog agar JWT di cookie `session_token` diperbarui dengan klaim `role: "admin"`.
3. Cek `GET /api/v1/auth/me` untuk memastikan `"role": "admin"`, lalu uji ulang endpoint admin.

---

## 4. Menjalankan Automated Test Scenario di Apidog

Agar bisa langsung menguji semua endpoint sekali klik (dan menghasilkan laporan test):
1. Buka tab **Tests** di sidebar kiri Apidog → klik **New Test Scenario** (misal `BudgetIn Smoke Test`).
2. Tambahkan langkah request secara berurutan:
   `GET /healthz` → `POST /auth/login` → `GET /auth/me` → `GET /regions` → `GET /prices/latest` → `GET /prices/history` → `GET /categories` → `GET /recipes/recommend` → `GET /recipes/{{recipe_id}}` → `POST /favorites/{{recipe_id}}` → `GET /favorites` → `PATCH /favorites/{{recipe_id}}` → `DELETE /favorites/{{recipe_id}}` → `POST /auth/logout`.
3. Pada tiap langkah, buka tab **Assertions** dan tambahkan minimal assertion **Status Code equals `200` / `201`**.
4. Klik **Run** untuk mengeksekusi seluruh skenario otomatis.

---

## 5. Troubleshooting Umum di Apidog

| Masalah | Penyebab | Solusi |
| :--- | :--- | :--- |
| `ECONNREFUSED` / gagal terhubung | Server Go belum menyala | Jalankan `cd backend && go run ./cmd/api` |
| `401 Unauthorized` di `/auth/me` atau `/favorites` | Belum login atau cookie terhapus | Jalankan `POST /api/v1/auth/login` dan cek tab **Cookies** di Apidog |
| `403 Forbidden` di `/prices/sync` | Akun masih ber-role `user` | Ubah role ke `admin` di DB lalu login ulang agar cookie JWT ter-refresh |
| `400 Bad Request` (`format UUID tidak valid`) | Variabel `{{region_id}}` / `{{recipe_id}}` masih kosong | Jalankan `GET /regions`, `GET /prices/latest`, dan `GET /recipes/recommend` dulu |
| `500` atau timeout di request pertama | Cold start koneksi Neon PostgreSQL | Tunggu beberapa detik lalu klik **Send** ulang (request berikutnya dilayani dari in-memory cache) |
