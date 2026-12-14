"use client";

import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ArrowLeftIcon, Container } from "@/components/ui";
import { getTermsDocument } from "@/data/legal.mock";
import { ROUTES } from "@/lib/routes";
import { TermsContent } from "./TermsContent";

export function TermsPageView() {
  const { locale, t } = useLocale();
  const termsDoc = getTermsDocument(locale);

  return (
    <main className="flex-1 py-10 sm:py-14">
      <Container className="max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={ROUTES.register}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary"
          >
            <ArrowLeftIcon />
            <span>{t("legal.backToRegister")}</span>
          </Link>

          <Link
            href={ROUTES.home}
            className="text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
          >
            {t("common.goHome")}
          </Link>
        </div>

        <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-[0_2px_12px_rgba(16,24,40,0.04)] sm:p-8">
          <header className="border-b border-border-subtle pb-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
              {termsDoc.title}
            </h1>
            <p className="mt-1.5 text-xs text-ink-muted sm:text-sm">
              {termsDoc.lastUpdated}
            </p>
          </header>

          <div className="mt-6">
            <TermsContent document={termsDoc} />
          </div>
        </article>
      </Container>
    </main>
  );
}
