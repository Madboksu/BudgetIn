"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, CloseIcon } from "@/components/ui";
import { BUDGETIN_TERMS } from "@/data/legal.mock";
import { ROUTES } from "@/lib/routes";
import { TermsContent } from "./TermsContent";

interface TermsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onAccept: () => void;
}

export function TermsModal({ isOpen, onClose, onAccept }: TermsModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <h2
              id="terms-modal-title"
              className="text-base font-extrabold tracking-tight text-ink-primary sm:text-lg"
            >
              {BUDGETIN_TERMS.title}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {BUDGETIN_TERMS.lastUpdated}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Syarat & Ketentuan"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <TermsContent document={BUDGETIN_TERMS} headingAs="h3" />
        </div>

        <footer className="flex flex-col gap-3 border-t border-border-subtle bg-surface-muted/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            href={ROUTES.terms}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-brand-primary hover:underline"
          >
            Buka halaman penuh
          </Link>

          <div className="flex items-center justify-end gap-2.5">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                onAccept();
                onClose();
              }}
            >
              Saya Setuju
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
