import type { Metadata } from "next";
import { AuthSplitLayout, RegisterForm } from "@/components/auth";
import { REGISTER_PANEL_CONTENT } from "@/data/auth.mock";

export const metadata: Metadata = {
  title: "Daftar Akun",
  description:
    "Buat akun BudgetIN gratis dan atur preferensi budget harianmu sekali untuk rekomendasi menu otomatis setiap hari.",
};

export default function RegisterPage() {
  return (
    <AuthSplitLayout panel={REGISTER_PANEL_CONTENT}>
      <RegisterForm />
    </AuthSplitLayout>
  );
}
