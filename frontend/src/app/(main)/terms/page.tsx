import type { Metadata } from "next";
import { TermsPageView } from "@/components/legal";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat dan ketentuan umum penggunaan layanan perencanaan menu dan referensi harga bahan pangan BudgetIN.",
};

export default function TermsPage() {
  return <TermsPageView />;
}
