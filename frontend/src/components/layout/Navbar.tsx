import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo, Container, UserIcon } from "@/components/ui";
import { HEADER_ACTIONS, NAV_LINKS } from "@/data/landing.mock";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { SearchBar } from "./SearchBar";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm">
      {/* Baris atas: Logo, Search Bar, dan Akun */}
      <div className="border-b border-border-subtle/75">
        <Container className="flex h-16 items-center justify-between gap-4">
          <BrandLogo className="shrink-0" />

          <div className="hidden flex-1 justify-center md:flex">
            <SearchBar className="max-w-[440px]" />
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={HEADER_ACTIONS.account.href}
              title="Masuk atau daftar akun BudgetIN"
              aria-label="Masuk ke Akun BudgetIN"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface-muted text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <UserIcon className="h-[18px] w-[18px]" />
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500"
              />
            </Link>

            <MobileMenu navLinks={NAV_LINKS} />
          </div>
        </Container>
      </div>

      {/* Baris kedua: Navigasi terpusat (desktop & tablet) */}
      <nav
        aria-label="Navigasi utama"
        className="hidden border-b border-border-subtle bg-surface md:block"
      >
        <Container>
          <Suspense fallback={<div className="h-[46px]" />}>
            <NavLinks items={NAV_LINKS} orientation="horizontal" />
          </Suspense>
        </Container>
      </nav>
    </header>
  );
}
