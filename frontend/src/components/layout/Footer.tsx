"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { BrandLogo, Container } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export function Footer() {
  const { t } = useLocale();

  const columns = [
    {
      heading: t("footer.navigationHeading"),
      links: [
        { label: t("nav.home"), href: ROUTES.home },
        { label: t("nav.prices"), href: ROUTES.prices },
        { label: t("nav.recipes"), href: ROUTES.recipes },
      ],
    },
    {
      heading: t("footer.helpHeading"),
      links: [
        { label: t("footer.signInAccount"), href: ROUTES.login },
        { label: t("footer.signUpAccount"), href: ROUTES.register },
        { label: t("footer.termsAndConditions"), href: ROUTES.terms },
      ],
    },
  ] as const;

  return (
    <footer className="mt-auto border-t border-border-subtle bg-canvas py-10">
      <Container>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <BrandLogo />
            <p className="mt-2 text-xs text-ink-muted">{t("footer.tagline")}</p>
          </div>

          {columns.map((column) => (
            <div key={column.heading} className="sm:col-span-3">
              <h2 className="text-xs font-bold tracking-tight text-ink-primary">
                {column.heading}
              </h2>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-ink-secondary transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
    </footer>
  );
}
