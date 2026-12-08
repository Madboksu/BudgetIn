import { Suspense } from "react";
import { BrandLogo, Container } from "@/components/ui";
import { NAV_ACTIONS, NAV_LINKS } from "@/data/landing.mock";
import { MobileMenu } from "./MobileMenu";
import { NavbarActions } from "./NavbarActions";
import { NavLinks } from "./NavLinks";
import { SearchBar } from "./SearchBar";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-sm">
      <Container className="flex h-[72px] items-center justify-between gap-4 lg:gap-6">
        <div className="flex flex-1 items-center gap-6 lg:gap-8">
          <BrandLogo className="shrink-0" />
          <div className="hidden w-full max-w-[360px] md:block">
            <SearchBar />
          </div>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-8 lg:flex"
        >
          <Suspense fallback={null}>
            <NavLinks items={NAV_LINKS} orientation="horizontal" />
          </Suspense>
          <NavbarActions
            loginAction={NAV_ACTIONS.login}
            createMenuAction={NAV_ACTIONS.createMenu}
          />
        </nav>

        <MobileMenu
          navLinks={NAV_LINKS}
          loginAction={NAV_ACTIONS.login}
          createMenuAction={NAV_ACTIONS.createMenu}
        />
      </Container>
    </header>
  );
}
