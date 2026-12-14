import { Suspense } from "react";
import {
  DisplayModeMenu,
  LocaleToggle,
  ThemeToggle,
} from "@/components/preferences";
import { BrandLogo, Container } from "@/components/ui";
import { NAV_LINKS } from "@/data/landing.mock";
import { AccountMenu } from "./AccountMenu";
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

        <div className="flex items-center justify-end gap-2">
          <DisplayModeMenu />
          <LocaleToggle className="hidden sm:inline-flex" />
          <ThemeToggle />
          <AccountMenu />
          <MobileMenu navLinks={NAV_LINKS} />
        </div>
      </Container>
    </header>
  );
}
