"use client";

import { useState } from "react";
import { Button, CloseIcon, MenuIcon } from "@/components/ui";
import { ROUTES } from "@/lib/routes";
import type { NavLinkItem } from "@/types/landing";
import { NavLinks } from "./NavLinks";
import { SearchBar } from "./SearchBar";

interface MobileMenuProps {
  readonly navLinks: readonly NavLinkItem[];
}

export function MobileMenu({ navLinks }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const closeMenu = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="mobile-navigation-drawer"
        aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        {isOpen ? <CloseIcon /> : <MenuIcon />}
      </button>

      {isOpen ? (
        <div
          id="mobile-navigation-drawer"
          className="absolute inset-x-0 top-full border-b border-border-subtle bg-surface px-4 pb-5 pt-4 shadow-lg sm:px-6"
        >
          <div className="mx-auto flex max-w-[1280px] flex-col gap-4">
            <SearchBar />

            <nav aria-label="Navigasi mobile">
              <NavLinks
                items={navLinks}
                orientation="vertical"
                onNavigate={closeMenu}
              />
            </nav>

            <div className="grid grid-cols-1 gap-2.5 border-t border-border-subtle pt-4 sm:grid-cols-2">
              <Button
                href={ROUTES.login}
                variant="outline"
                size="md"
                onClick={closeMenu}
                className="w-full border-border-subtle"
              >
                Masuk
              </Button>
              <Button
                href={ROUTES.register}
                variant="primary"
                size="md"
                onClick={closeMenu}
                className="w-full"
              >
                Daftar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
