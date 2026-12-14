"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth";
import { useLocale } from "@/components/preferences";
import { BookmarkIcon } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountMenu() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!user) {
    return (
      <Link
        href={ROUTES.login}
        title={t("nav.signInTitle")}
        aria-label={t("nav.signInAria")}
        className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-primary bg-brand-primary px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:border-brand-primary-hover hover:bg-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        Login
      </Link>
    );
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      setIsOpen(false);
      router.push(ROUTES.login);
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={t("nav.accountMenuAria", { name: user.name })}
        className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white shadow-xs transition-colors hover:bg-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        <span>{getInitials(user.name)}</span>
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500"
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-lg"
        >
          <div className="border-b border-border-subtle px-4 py-3">
            <p className="truncate text-sm font-bold text-ink-primary">
              {user.name}
            </p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
            <span className="mt-1.5 inline-flex rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-primary">
              {user.role}
            </span>
          </div>

          <div className="space-y-0.5 p-1.5">
            <Link
              href={ROUTES.savedRecipes}
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-ink-primary transition-colors hover:bg-brand-soft hover:text-brand-primary"
            >
              <BookmarkIcon className="h-3.5 w-3.5 text-brand-primary" />
              <span>{t("nav.savedRecipes")}</span>
            </Link>

            <button
              type="button"
              role="menuitem"
              disabled={isLoggingOut}
              onClick={() => void handleLogout()}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <span>
                {isLoggingOut ? t("nav.loggingOut") : t("nav.logoutAccount")}
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
