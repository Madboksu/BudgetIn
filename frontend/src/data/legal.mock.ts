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
        "Harga bahan pangan yang ditampilkan bersumber dari data referensi publik (seperti SISKAPERBAPO) dan laporan kontribusi pengguna lokal.",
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
