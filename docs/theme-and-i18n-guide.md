# Panduan Fitur Dark/Light Mode & Ganti Bahasa (ID/EN) BudgetIN

Dokumen ini menjelaskan arsitektur, *best practice*, cara kerja, dan panduan pengembangan untuk fitur **Dark Mode / Light Mode Toggle** serta **Language Switcher (Bahasa Indonesia / English)** di frontend **BudgetIN** (Next.js 16 App Router + React 19 + Tailwind CSS v4).

---

## 1. Ringkasan Fitur

1. **Dark Mode / Light Mode Toggle (`ThemeToggle`)**
   - Tersedia di **Navbar** (desktop & mobile), **Mobile Menu drawer**, dan halaman **Login / Register** (`AuthSplitLayout`).
   - Secara default mengikuti preferensi sistem operasi (`prefers-color-scheme: dark`), dan langsung menyimpan pilihan pengguna secara persisten di `localStorage` (`budgetin:theme`).
   - **Zero-FOUC (bebas kedipan tema)** saat reload halaman karena script inisialisasi dieksekusi sinkron sebelum React melakukan hidrasi.
   - Sinkron otomatis antar-tab browser melalui event `storage`.

2. **Language Switcher ID / EN (`LocaleToggle`)**
   - Tombol segmented pill **ID | EN** yang tersedia di **Navbar**, **Mobile Menu drawer**, dan halaman **Login / Register**.
   - Default bahasa adalah **Bahasa Indonesia (`id`)**, dan pengguna dapat beralih ke **English (`en`)** kapan saja tanpa mengubah struktur URL route.
   - Pilihan bahasa disimpan secara persisten di `localStorage` (`budgetin:locale`) dan cookie (`budgetin_locale`), menyinkronkan atribut `<html lang="id|en">`, serta sinkron antar-tab browser.

---

## 2. Best Practice yang Diterapkan

### 2.1 Dark / Light Mode
| Aspek | Implementasi Best Practice |
| :--- | :--- |
| **Semantic Design Tokens** | Warna tema didefinisikan sebagai CSS custom properties di `:root` dan `.dark` pada `frontend/src/app/globals.css`, lalu dipetakan ke Tailwind v4 via `@theme inline`. Komponen cukup memakai kelas semantik (`bg-canvas`, `bg-surface`, `text-ink-primary`, `border-border-subtle`). |
| **Tailwind CSS v4 Class Strategy** | Menambahkan `@custom-variant dark (&:where(.dark, .dark *));` di `globals.css` agar utility `dark:*` mengikuti class `.dark` pada `<html>` (bukan sekadar media query OS). |
| **Native UI `color-scheme`** | Mengatur `color-scheme: light` pada `:root` dan `color-scheme: dark` pada `.dark` agar scrollbar, input, dan dropdown native browser ikut menyesuaikan tema. |
| **Anti-FOUC Pre-Hydration Script** | `getThemeInitScript()` di `frontend/src/lib/theme.ts` disuntikkan ke `<head>` pada `frontend/src/app/layout.tsx` (dengan `suppressHydrationWarning` di `<html>`) agar class `.dark` sudah aktif sebelum frame pertama dirender. |
| **React 19 `useSyncExternalStore`** | `ThemeProvider` menggunakan `useSyncExternalStore` untuk membaca `localStorage` dan `matchMedia("(prefers-color-scheme: dark)")` tanpa `setState` di dalam `useEffect`, sehingga lolos aturan ketat React 19 / ESLint (`react-hooks/set-state-in-effect`) dan bebas hydration mismatch. |
| **Aksesibilitas (a11y)** | Tombol toggle dilengkapi `aria-label`, `title`, `aria-pressed`, serta focus ring yang jelas. |

### 2.2 Internationalization (ID / EN)
| Aspek | Implementasi Best Practice |
| :--- | :--- |
| **Type-Safe Dictionaries** | Kamus `idDictionary` (`dictionaries/id.ts`) menjadi *source of truth* tipe `TranslationDictionary` dan `TranslationKey` (dot-notation). Kamus `enDictionary` (`dictionaries/en.ts`) wajib memenuhi tipe `TranslationDictionary`, sehingga TypeScript otomatis menggagalkan compile jika ada key yang lupa diterjemahkan. |
| **Parameter Interpolation** | Fungsi `t("key", { param: value })` dan `formatMessage()` mendukung placeholder dinamis seperti `{date}`, `{name}`, `{start}`, `{end}`, `{total}`. |
| **Persistensi & Sinkronisasi** | Disimpan di `localStorage` (`budgetin:locale`) dan cookie (`budgetin_locale`, `SameSite=Lax`, 1 tahun), menyinkronkan `<html lang="id|en">` sejak pre-hydration, serta sinkron lintas tab via event `storage`. |
| **Locale-Aware Formatting** | Helper di `frontend/src/lib/format.ts` (`formatDuration`, `formatServings`, `formatPriceDelta`, `formatShortDate`) menerima parameter opsional `locale: Locale = "id"`, menjaga kompatibilitas mundur sekaligus memformat teks sesuai bahasa aktif (mis. `20 mnt` vs `20 min`, `2 Porsi` vs `2 Servings`, `Tetap` vs `Stable`). |

---

## 3. Struktur File Terkait

### File Baru
- `frontend/src/lib/theme.ts` — Tipe tema (`ThemePreference`, `ResolvedTheme`), helper `resolveTheme`, persistensi `localStorage`, `applyThemeToDocument`, dan `getThemeInitScript`.
- `frontend/src/lib/i18n/config.ts` — Daftar locale (`id`, `en`), konstanta storage/cookie, helper baca/simpan locale, dan `getLocaleInitScript`.
- `frontend/src/lib/i18n/dictionaries/id.ts` — Kamus Bahasa Indonesia dan definisi tipe `TranslationDictionary`.
- `frontend/src/lib/i18n/dictionaries/en.ts` — Kamus Bahasa Inggris tervalidasi tipe.
- `frontend/src/lib/i18n/index.ts` — Helper `getDictionary`, `translate`, `formatMessage`, dan tipe `TranslationKey`.
- `frontend/src/components/preferences/ThemeProvider.tsx` — Context provider dan hook `useTheme()`.
- `frontend/src/components/preferences/LocaleProvider.tsx` — Context provider dan hook `useLocale()`.
- `frontend/src/components/preferences/ThemeToggle.tsx` — Tombol toggle Dark/Light Mode.
- `frontend/src/components/preferences/LocaleToggle.tsx` — Tombol segmented pill `ID | EN`.
- `frontend/src/components/preferences/index.ts` — Barrel export komponen dan hooks preferensi.
- `frontend/src/lib/__tests__/theme-and-i18n.test.ts` — Unit test untuk helper tema, paritas key kamus ID/EN, interpolasi terjemahan, dan formatter berbasis locale.

### File Utama yang Diperbarui
- `frontend/src/app/globals.css` — Menambahkan `@custom-variant dark` dan palet token warna `.dark`.
- `frontend/src/app/layout.tsx` — Menyuntikkan pre-hydration init script, `suppressHydrationWarning`, serta membungkus aplikasi dengan `<ThemeProvider>` dan `<LocaleProvider>`.
- `frontend/src/components/ui/Icons.tsx` & `index.ts` — Menambahkan `SunIcon`, `MoonIcon`, dan `GlobeIcon`.
- `frontend/src/components/ui/Button.tsx` & `FormField.tsx` — Penyesuaian kontras dark mode.
- `frontend/src/components/layout/Navbar.tsx`, `MobileMenu.tsx`, `AccountMenu.tsx`, `Footer.tsx` — Pemasangan `ThemeToggle` & `LocaleToggle` serta integrasi terjemahan.
- `frontend/src/components/auth/AuthSplitLayout.tsx`, `AuthBrandPanel.tsx`, `LoginForm.tsx`, `RegisterForm.tsx` — Integrasi toggle tema/bahasa, terjemahan, dan kontras dark mode.
- `frontend/src/components/landing/*` & `frontend/src/components/prices/*` — Integrasi `useLocale()` dan formatters berbasis locale.
- `frontend/src/lib/format.ts` — Menambahkan dukungan parameter opsional `locale`.

---

## 4. Cara Menggunakan di Komponen

### 4.1 Menggunakan Tema (`useTheme`)
```tsx
"use client";

import { useTheme } from "@/components/preferences";

export function ExampleThemeStatus() {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();

  return (
    <button type="button" onClick={toggleTheme}>
      Aktif: {resolvedTheme} (preferensi: {theme})
    </button>
  );
}
```

### 4.2 Menggunakan Terjemahan (`useLocale`)
```tsx
"use client";

import { useLocale } from "@/components/preferences";
import { formatDuration } from "@/lib/format";

export function ExampleTranslatedCard() {
  const { locale, t } = useLocale();

  return (
    <div>
      <h2>{t("landing.inspirationHeading")}</h2>
      <p>{formatDuration(20, locale)}</p>
    </div>
  );
}
```

### 4.3 Cara Menambah Key Terjemahan Baru
1. Tambahkan key baru di `frontend/src/lib/i18n/dictionaries/id.ts`.
2. Tambahkan terjemahan Bahasa Inggris dengan struktur key yang sama di `frontend/src/lib/i18n/dictionaries/en.ts`.
3. Gunakan di komponen lewat `t("bagian.namaKey")` — TypeScript akan memberikan autocomplete sekaligus validasi kompilasi.
4. Jalankan `npm run test:unit` untuk memastikan test paritas key (`id` vs `en`) lulus.

### 4.4 Cara Menulis Styling Dark Mode pada Komponen Baru
1. **Utamakan token semantik** yang sudah ada (`bg-canvas`, `bg-surface`, `bg-surface-muted`, `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`, `border-border-subtle`, `bg-brand-soft`, `bg-status-down-bg`, dll.) — warna akan otomatis berubah saat dark mode aktif tanpa perlu kelas `dark:` tambahan.
2. Jika memakai warna utilitas Tailwind secara langsung (misalnya alert merah `bg-red-50 text-red-700 border-red-200`), selalu pasangkan varian `dark:` seperti:
   ```tsx
   className="border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
   ```

---

## 5. Verifikasi & Pengujian

Jalankan perintah berikut dari direktori `frontend/`:

```bash
# 1. Type-check TypeScript (termasuk validasi key i18n)
npx tsc --noEmit

# 2. Linting ESLint (termasuk aturan React 19 hooks)
npm run lint

# 3. Unit test (termasuk theme-and-i18n.test.ts)
npm run test:unit
```

### Checklist Uji Manual di Browser
- Klik ikon **Moon / Sun** di Navbar → seluruh tampilan berpindah antara Light dan Dark Mode, lalu refresh halaman untuk memastikan tema tetap bertahan tanpa kedipan putih (FOUC).
- Klik tombol **ID / EN** di Navbar → teks pada Landing Page, Navbar, Footer, Daftar Harga Bahan, dan halaman Login/Register langsung berubah bahasa, atribut `<html lang>` ikut berubah, dan tetap bertahan setelah refresh.
- Uji pada viewport mobile (lebar `< 768px`) → buka menu hamburger untuk memastikan `LocaleToggle` dan `ThemeToggle` mudah diakses.
