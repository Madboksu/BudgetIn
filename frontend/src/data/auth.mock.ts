import type { AuthPanelContent, RegionOption } from "@/types/auth";

export const LOGIN_PANEL_CONTENT: AuthPanelContent = {
  tone: "dark",
  eyebrow: "BUDGETIN • SMART DAILY MEAL PLANNER",
  headlineLines: [
    "Masak hemat setiap",
    "hari, tersimpan rapi",
    "di satu akun.",
  ],
  visual: {
    src: "/images/auth-cooking-placeholder.svg",
    alt: "Ilustrasi dummy belanja bahan pangan dan memasak hemat BudgetIN",
    width: 480,
    height: 360,
  },
};

export const REGISTER_PANEL_CONTENT: AuthPanelContent = {
  tone: "brand",
  eyebrow: "BUDGETIN • DAFTAR AKUN GRATIS",
  headlineLines: [
    "Atur budget harian",
    "sekali, langsung",
    "siap masak tiap hari.",
  ],
  visual: {
    src: "/images/auth-cooking-placeholder.svg",
    alt: "Ilustrasi dummy perencanaan budget masak harian BudgetIN",
    width: 480,
    height: 360,
  },
};

export const LOGIN_COPY = {
  title: "Masuk ke Akun BudgetIN",
  subtitle:
    "Lanjutkan rencana menu harian, pantau harga bahan, dan resep favoritmu.",
  emailLabel: "Email",
  emailPlaceholder: "siti.rahmawati@gmail.com",
  passwordLabel: "Password",
  passwordPlaceholder: "••••••••••••",
  rememberLabel: "Ingat saya",
  forgotPasswordLabel: "Lupa password?",
  submitLabel: "Masuk",
  submittingLabel: "Memproses...",
  noAccountText: "Belum punya akun?",
  registerLinkLabel: "Daftar",
  backHomeLabel: "Kembali ke Beranda",
} as const;

export const REGISTER_COPY = {
  title: "Buat Akun BudgetIN",
  subtitle:
    "Daftar untuk mulai menyusun menu harian sesuai harga bahan di wilayahmu.",
  fullNameLabel: "Nama Lengkap",
  fullNamePlaceholder: "Siti Rahmawati",
  emailLabel: "Email",
  emailPlaceholder: "siti.rahmawati@gmail.com",
  passwordLabel: "Password",
  passwordPlaceholder: "Minimal 8 karakter",
  confirmPasswordLabel: "Konfirmasi Password",
  confirmPasswordPlaceholder: "Ulangi password",
  regionLabel: "Wilayah / Kota",
  regionPlaceholder: "Pilih wilayah / kota...",
  regionHint:
    "Digunakan untuk menyesuaikan referensi harga bahan pangan SISKAPERBAPO di wilayahmu.",
  submitLabel: "Daftar",
  submittingLabel: "Mendaftarkan...",
  hasAccountText: "Sudah punya akun?",
  loginLinkLabel: "Masuk",
  backHomeLabel: "Kembali ke Beranda",
} as const;

export const REGION_OPTIONS: readonly RegionOption[] = [
  { value: "surabaya", label: "Kota Surabaya" },
  { value: "sidoarjo", label: "Kab. Sidoarjo" },
  { value: "gresik", label: "Kab. Gresik" },
  { value: "malang", label: "Kota Malang" },
  { value: "batu", label: "Kota Batu" },
  { value: "mojokerto", label: "Kota Mojokerto" },
  { value: "pasuruan", label: "Kota Pasuruan" },
  { value: "kediri", label: "Kota Kediri" },
  { value: "jember", label: "Kab. Jember" },
  { value: "banyuwangi", label: "Kab. Banyuwangi" },
];
