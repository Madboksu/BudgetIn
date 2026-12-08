import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo, Container, UserIcon } from "@/components/ui";
import { HEADER_ACTIONS, NAV_LINKS } from "@/data/landing.mock";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-sm">
      <Container className="flex h-16 items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center justify-self-start">
          <BrandLogo className="shrink-0" />
        </div>

        <nav
          aria-label="Navigasi utama"
          className="hidden h-full items-center md:flex"
        >
          <Suspense fallback={<div className="h-full w-64" />}>
            <NavLinks items={NAV_LINKS} orientation="horizontal" />
          </Suspense>
        </nav>

        <div className="flex items-center justify-end gap-2.5">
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
    </header>
  );
}
