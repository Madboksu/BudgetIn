import type { Metadata } from "next";
import { AuthSplitLayout, LoginForm } from "@/components/auth";
import { LOGIN_PANEL_CONTENT } from "@/data/auth.mock";

export const metadata: Metadata = {
  title: "Masuk Akun",
  description:
    "Masuk ke akun BudgetIN untuk melanjutkan rencana menu harian, kontribusi harga, dan resep favoritmu.",
};

export default function LoginPage() {
  return (
    <AuthSplitLayout panel={LOGIN_PANEL_CONTENT}>
      <LoginForm />
    </AuthSplitLayout>
  );
}
