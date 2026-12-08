import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "BudgetIN — Masak Cerdas Sesuai Budget Harianmu",
    template: "%s | BudgetIN",
  },
  description:
    "Susun sarapan, makan siang, dan makan malam sesuai budget harianmu dengan data harga resmi SISKAPERBAPO dan kontribusi warga lokal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas text-ink-primary">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
