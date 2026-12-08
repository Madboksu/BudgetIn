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
  identifierLabel: "Email atau Nomor HP",
  identifierPlaceholder: "siti.rahmawati@gmail.com",
  passwordLabel: "Password",
  passwordPlaceholder: "••••••••••••",
  rememberLabel: "Ingat saya",
  forgotPasswordLabel: "Lupa password?",
  submitLabel: "Masuk",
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
  locationTitle: "Akses Lokasi Harga Bahan",
  locationDescription:
    "Izinkan akses lokasi agar BudgetIN bisa menampilkan harga bahan pangan sesuai wilayahmu.",
  locationButtonIdle: "Izinkan Akses Lokasi",
  locationButtonLoading: "Mendeteksi lokasi...",
  locationButtonRetry: "Perbarui Lokasi",
  manualRegionLabel: "Atau pilih wilayah secara manual",
  termsLabel: "Saya menyetujui Syarat & Ketentuan BudgetIN.",
  submitLabel: "Daftar",
  hasAccountText: "Sudah punya akun?",
  loginLinkLabel: "Masuk",
  backHomeLabel: "Kembali ke Beranda",
} as const;

export const REGION_OPTIONS: readonly RegionOption[] = [
  { value: "surabaya", label: "Surabaya", lat: -7.2575, lng: 112.7521 },
  { value: "sidoarjo", label: "Sidoarjo", lat: -7.4478, lng: 112.7183 },
  { value: "gresik", label: "Gresik", lat: -7.1567, lng: 112.6555 },
  { value: "malang", label: "Malang", lat: -7.9666, lng: 112.6326 },
];
