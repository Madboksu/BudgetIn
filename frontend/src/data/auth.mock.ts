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
  regionLabel: "Wilayah / Kota (Jawa Timur)",
  regionPlaceholder: "Pilih wilayah Jawa Timur...",
  regionHint:
    "Digunakan untuk menyesuaikan referensi harga bahan pangan PIHPS Bank Indonesia wilayah Jawa Timur.",
  submitLabel: "Daftar",
  submittingLabel: "Mendaftarkan...",
  hasAccountText: "Sudah punya akun?",
  loginLinkLabel: "Masuk",
  backHomeLabel: "Kembali ke Beranda",
} as const;

export const REGION_OPTIONS: readonly RegionOption[] = [
  { value: "Jawa Timur", label: "Jawa Timur (Rata-rata Provinsi)" },
  { value: "Kab. Banyuwangi", label: "Kab. Banyuwangi" },
  { value: "Kab. Jember", label: "Kab. Jember" },
  { value: "Kab. Sumenep", label: "Kab. Sumenep" },
  { value: "Kota Blitar", label: "Kota Blitar" },
  { value: "Kota Kediri", label: "Kota Kediri" },
  { value: "Kota Madiun", label: "Kota Madiun" },
  { value: "Kota Malang", label: "Kota Malang" },
  { value: "Kota Probolinggo", label: "Kota Probolinggo" },
  { value: "Kota Surabaya", label: "Kota Surabaya" },
];
