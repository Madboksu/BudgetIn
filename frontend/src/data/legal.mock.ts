import type { Locale } from "@/lib/i18n/config";
import type { TermsDocument } from "@/types/legal";

export const BUDGETIN_TERMS: TermsDocument = {
  title: "Syarat & Ketentuan BudgetIN",
  lastUpdated: "Terakhir diperbarui: Desember 2026",
  intro:
    "Selamat datang di BudgetIN. Dengan membuat akun atau menggunakan layanan kami, kamu menyetujui syarat dan ketentuan penggunaan berikut.",
  sections: [
    {
      id: "penerimaan",
      title: "1. Penerimaan Ketentuan",
      paragraphs: [
        "Syarat & Ketentuan ini mengatur penggunaan situs web, fitur perencanaan menu harian, informasi harga bahan pangan, serta seluruh layanan yang disediakan oleh BudgetIN.",
        "Jika kamu tidak menyetujui sebagian atau seluruh ketentuan ini, mohon untuk tidak melanjutkan pendaftaran atau penggunaan layanan.",
      ],
    },
    {
      id: "akun-keamanan",
      title: "2. Akun & Keamanan Pengguna",
      paragraphs: [
        "Kamu wajib memberikan informasi yang benar dan akurat saat mendaftar, termasuk nama, alamat email, dan pilihan wilayah.",
        "Kamu bertanggung jawab penuh menjaga kerahasiaan kata sandi serta seluruh aktivitas yang dilakukan melalui akunmu.",
      ],
    },
    {
      id: "informasi-harga",
      title: "3. Informasi Harga Bahan & Estimasi Budget",
      paragraphs: [
        "Harga bahan pangan yang ditampilkan bersumber dari data referensi publik (seperti PIHPS Bank Indonesia & SISKAPERBAPO) dan laporan kontribusi pengguna lokal.",
        "Seluruh harga dan kalkulasi estimasi budget masakan bersifat informatif dan dapat berbeda dari harga aktual di pasar tradisional, minimarket, atau toko setempat.",
      ],
    },
    {
      id: "kontribusi-pengguna",
      title: "4. Kontribusi & Etika Penggunaan",
      paragraphs: [
        "Pengguna dilarang menyalahgunakan layanan, mengirim data harga palsu secara sengaja, atau melakukan tindakan yang mengganggu keamanan dan ketersediaan sistem.",
        "BudgetIN berhak meninjau, memverifikasi, atau menghapus kontribusi yang dinilai tidak akurat atau melanggar ketentuan.",
      ],
    },
    {
      id: "privasi-wilayah",
      title: "5. Penggunaan Data & Privasi",
      paragraphs: [
        "Informasi akun dan pilihan wilayah digunakan untuk mempersonalisasi referensi harga bahan pangan serta menyimpan rencana menu dan resep favoritmu.",
        "BudgetIN berkomitmen menjaga keamanan data pengguna dan tidak memperjualbelikan data pribadi kepada pihak ketiga.",
      ],
    },
    {
      id: "perubahan-layanan",
      title: "6. Batasan Tanggung Jawab & Perubahan Ketentuan",
      paragraphs: [
        "Layanan BudgetIN disediakan sebagaimana adanya (as is) dan terus dikembangkan. Kami tidak bertanggung jawab atas kerugian langsung maupun tidak langsung yang timbul akibat perbedaan harga di lapangan.",
        "BudgetIN dapat memperbarui Syarat & Ketentuan ini sewaktu-waktu. Versi terbaru akan selalu tersedia pada halaman ini.",
      ],
    },
  ],
};

export const BUDGETIN_TERMS_EN: TermsDocument = {
  title: "BudgetIN Terms & Conditions",
  lastUpdated: "Last updated: December 2026",
  intro:
    "Welcome to BudgetIN. By creating an account or using our services, you agree to the following terms and conditions.",
  sections: [
    {
      id: "penerimaan",
      title: "1. Acceptance of Terms",
      paragraphs: [
        "These Terms & Conditions govern your access to the website, daily meal budget planner, food ingredient price data, and all services provided by BudgetIN.",
        "If you do not agree to any part of these terms, please do not proceed with registration or using our services.",
      ],
    },
    {
      id: "akun-keamanan",
      title: "2. User Account & Security",
      paragraphs: [
        "You must provide accurate and truthful information when signing up, including your name, email address, and preferred region.",
        "You are solely responsible for maintaining the confidentiality of your password and for all activities performed under your account.",
      ],
    },
    {
      id: "informasi-harga",
      title: "3. Ingredient Prices & Budget Estimates",
      paragraphs: [
        "Displayed food prices are sourced from public reference datasets (such as PIHPS Bank Indonesia & SISKAPERBAPO) and local community reports.",
        "All prices and recipe cost estimates are provided for informational purposes and may differ from actual prices at local traditional markets, supermarkets, or grocery stores.",
      ],
    },
    {
      id: "kontribusi-pengguna",
      title: "4. Acceptable Use & Contributions",
      paragraphs: [
        "Users may not misuse the platform, intentionally submit false price data, or perform actions that compromise system security and availability.",
        "BudgetIN reserves the right to review, verify, or remove submissions deemed inaccurate or in violation of these terms.",
      ],
    },
    {
      id: "privasi-wilayah",
      title: "5. Data Usage & Privacy",
      paragraphs: [
        "Account details and regional preferences are used to personalize food price references and store your meal plans and favorite recipes.",
        "BudgetIN is committed to protecting user data and does not sell personal information to third parties.",
      ],
    },
    {
      id: "perubahan-layanan",
      title: "6. Limitation of Liability & Updates",
      paragraphs: [
        "BudgetIN is provided 'as is' and is continuously evolving. We are not liable for any direct or indirect loss arising from real-world market price differences.",
        "BudgetIN may update these Terms & Conditions from time to time. The latest version will always remain available on this page.",
      ],
    },
  ],
};

export function getTermsDocument(locale: Locale): TermsDocument {
  return locale === "en" ? BUDGETIN_TERMS_EN : BUDGETIN_TERMS;
}
