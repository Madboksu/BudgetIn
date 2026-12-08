# BudgetIn

Aplikasi web manajemen keuangan dan anggaran kolaboratif (*Joint Project — Design Course & Advanced Web Programming*).

## Live URLs
- **Frontend (Next.js):** `[Akan diisi setelah deploy ke Vercel]`
- **Backend API (Go):** `[Akan diisi setelah deploy ke Fly.io/Railway/Render]`
- **API Health Check:** `[URL_BACKEND]/healthz`

---

## Anggota Tim & Peran

| Nama | NIM | Role Tim | Concept Ownership |
| :--- | :--- | :--- | :--- |
| `[Nama Anggota 1]` | `[NIM]` | Project Lead | `[Nama Concept]` |
| `[Nama Anggota 2]` | `[NIM]` | Design Lead | `[Nama Concept]` |
| `[Nama Anggota 3]` | `[NIM]` | Backend Lead | `[Nama Concept]` |
| `[Nama Anggota 4]` | `[NIM]` | Frontend Lead | `[Nama Concept]` |
| `[Nama Anggota 5]` | `[NIM]` | QA & DevOps Lead | `[Nama Concept]` |

---

## Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Zod
- **Backend:** Go (`net/http`, `chi`), `pgx`, `sqlc`, `goose` (migrations), `go-playground/validator`
- **Database:** PostgreSQL (Hosted on **Neon**)
- **Testing & CI:** `go test`, Playwright (E2E), GitHub Actions (`golangci-lint`, `go vet`, `govulncheck`)

---

## Struktur Repositori

```text
BudgetIn/
├── backend/                  # Go REST API & akses database Neon
│   ├── cmd/
│   │   ├── api/              # Entry point HTTP server
│   │   └── seed/             # Script seeding data awal
│   ├── internal/
│   │   ├── api/              # HTTP handlers, middleware, & validasi request
│   │   ├── concepts/         # Package terisolasi per concept (state, sqlc, actions, unit tests)
│   │   ├── db/               # Koneksi pool database
│   │   └── syncs/            # Orchestrator antar-concept
│   ├── migrations/           # File migrasi SQL (goose)
│   ├── .env.example          # Template environment variables backend
│   └── go.mod
├── frontend/                 # Aplikasi Next.js (Presentation layer)
│   ├── app/                  # Halaman & routing (App Router)
│   ├── .env.example          # Template environment variables frontend
│   └── package.json
└── docs/                     # Dokumen desain & teknis
    ├── part-a-vsd.md         # Analisis Masalah & Value Sensitive Design (Part A)
    ├── part-b-design.md      # Functional Design, Concepts, Syncs, ERD, Wireframes (Part B)
    ├── openapi.yaml          # Kontrak REST API (OpenAPI 3)
    ├── weekly.md             # Log progres & perubahan desain mingguan
    ├── ai-log.md             # Log penggunaan AI (Part E)
    └── ai-use-report.md      # Laporan evaluasi penggunaan AI (Week 8)
```

---

## Panduan Setup Lokal (Untuk Rekan Tim)

### Prasyarat
- **Go** (versi 1.22 atau terbaru)
- **Node.js** (versi 20 LTS atau terbaru)
- **Git**

### 1. Clone Repositori
```bash
git clone <URL_REPO_GITHUB>
cd BudgetIn
```

### 2. Setup Backend (Go + Neon)
1. Masuk ke folder `backend` dan salin template `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
   *(Pengguna Windows PowerShell dapat menggunakan: `Copy-Item .env.example .env`)*
2. Minta kredensial `DATABASE_URL` Neon dari Project/Backend Lead, lalu masukkan ke dalam file `backend/.env`.
3. Instal dependensi dan jalankan server:
   ```bash
   go mod tidy
   go run main.go
   ```
   Server backend akan berjalan di `http://localhost:8080`.

### 3. Setup Frontend (Next.js)
1. Buka terminal baru, masuk ke folder `frontend`, dan salin template `.env`:
   ```bash
   cd frontend
   cp .env.example .env.local
   ```
2. Instal dependensi dan jalankan server development:
   ```bash
   npm install
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

---

## Environment Variables

Jangan pernah melakukan *commit* file `.env` atau `.env.local` ke GitHub.

### Backend (`backend/.env`)
| Variabel | Deskripsi | Contoh Nilai |
| :--- | :--- | :--- |
| `DATABASE_URL` | Connection string PostgreSQL dari Neon | `postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require` |
| `PORT` | Port server REST API Go | `8080` |
| `JWT_SECRET` | Secret key untuk penandatanganan token/session | `rahasia_lokal_minimal_32_karakter` |

### Frontend (`frontend/.env.local`)
| Variabel | Deskripsi | Contoh Nilai |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base URL server REST API Go | `http://localhost:8080` |

---

## Menjalankan Pengujian (Testing)

### Backend (Unit & Integration Tests)
```bash
cd backend
go test -v -race ./...
```
Untuk mengecek *statement coverage*:
```bash
go test -coverprofile=coverage.out ./internal/...
go tool cover -func=coverage.out
```

### Frontend (Lint, Type-check, & E2E)
```bash
cd frontend
npm run lint
npm run build
npx playwright test
```

---

## Alur Kerja Kolaborasi (Git Workflow)

Branch `main` dilindungi (*protected*). Dilarang melakukan *push* langsung ke `main`.

1. **Sinkronisasi dengan `main` terbaru:**
   ```bash
   git checkout main
   git pull origin main
   ```
2. **Buat branch baru** sesuai fitur/tugas dari GitHub Projects board:
   - Fitur baru: `git checkout -b feat/nama-fitur`
   - Perbaikan bug: `git checkout -b fix/nama-bug`
   - Dokumentasi: `git checkout -b docs/nama-dokumen`
3. **Commit perubahan** dengan pesan yang jelas (*Conventional Commits*):
   ```bash
   git commit -m "feat(concept): add budget allocation action"
   ```
4. **Push branch dan buat Pull Request (PR):**
   ```bash
   git push -u origin feat/nama-fitur
   ```
   - Buka Pull Request ke `main` di GitHub.
   - Isi **AI Disclosure Checklist** pada deskripsi PR (dan catat di `docs/ai-log.md` jika menggunakan bantuan AI).
   - Pastikan seluruh pengecekan CI (lint, test, coverage) berstatus hijau.
   - Minta minimal **1 anggota tim lain** untuk melakukan *code review* sebelum *merge*.

---

## Dokumen Proyek (`/docs`)
- [Part A: Problem Framing & Value Sensitive Design](./docs/part-a-vsd.md)
- [Part B: Functional Design, Concepts, Syncs & ERD](./docs/part-b-design.md)
- [API Documentation (OpenAPI)](./docs/openapi.yaml)
- [Weekly Progress & Design Change Log](./docs/weekly.md)
- [AI Use Log](./docs/ai-log.md)