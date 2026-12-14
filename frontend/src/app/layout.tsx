import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import {
  LocaleProvider,
  MultiScreenProvider,
  ThemeProvider,
} from "@/components/preferences";
import { getLocaleInitScript } from "@/lib/i18n/config";
import { getThemeInitScript } from "@/lib/theme";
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

const preferencesInitScript = `${getThemeInitScript()}${getLocaleInitScript()}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: preferencesInitScript }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas text-ink-primary transition-colors duration-150">
        <ThemeProvider>
          <LocaleProvider>
            <MultiScreenProvider>
              <AuthProvider>{children}</AuthProvider>
            </MultiScreenProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
