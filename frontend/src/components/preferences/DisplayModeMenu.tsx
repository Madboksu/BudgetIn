"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { useLocale } from "./LocaleProvider";
import { useMultiScreen } from "./MultiScreenProvider";

interface DisplayModeMenuProps {
  readonly className?: string;
}

function MonitorIcon({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  );
}

export function DisplayModeMenu({ className }: DisplayModeMenuProps) {
  const {
    mode,
    role,
    isConnected,
    secondaryPath,
    popupBlocked,
    openDuplicateScreen,
    openExtendedScreen,
    sendRouteToSecondary,
    disconnectScreen,
  } = useMultiScreen();
  const { t } = useLocale();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const isActive = isConnected && mode !== "single";

  const quickRoutes = [
    { label: t("display.pageHome"), path: ROUTES.home },
    { label: t("display.pageRecipes"), path: ROUTES.recipes },
    { label: t("display.pagePrices"), path: ROUTES.prices },
    { label: t("display.pageSaved"), path: ROUTES.savedRecipes },
  ];

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("display.buttonLabel")}
        title={t("display.buttonLabel")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        data-testid="display-mode-trigger"
        className={cn(
          "relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface-muted text-ink-primary transition-colors",
          "hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
          isActive && "border-brand-primary bg-brand-soft text-brand-primary",
        )}
      >
        <MonitorIcon className="h-[18px] w-[18px]" />
        {isActive ? (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brand-primary ring-2 ring-surface"
          />
        ) : null}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label={t("display.menuTitle")}
          data-testid="display-mode-menu"
          className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-border-subtle bg-surface p-4 shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink-primary">
              {t("display.menuTitle")}
            </h3>
            <span
              data-testid="display-mode-status"
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                isActive
                  ? "bg-brand-soft text-brand-primary"
                  : "bg-surface-muted text-ink-secondary",
              )}
            >
              {isActive
                ? `${t("display.statusConnected")} (${mode})`
                : t("display.statusIdle")}
            </span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              data-testid="display-mode-duplicate-btn"
              onClick={() => {
                openDuplicateScreen();
                setIsOpen(false);
              }}
              className={cn(
                "w-full cursor-pointer rounded-xl border p-3 text-left transition-colors",
                mode === "duplicate" && isConnected
                  ? "border-brand-primary bg-brand-soft/60"
                  : "border-border-subtle bg-surface-muted/50 hover:border-brand-primary/60 hover:bg-brand-soft/30",
              )}
            >
              <div className="text-xs font-semibold text-ink-primary">
                {t("display.duplicateTitle")}
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                {t("display.duplicateDesc")}
              </p>
            </button>

            <button
              type="button"
              data-testid="display-mode-extended-btn"
              onClick={() => {
                openExtendedScreen();
                setIsOpen(false);
              }}
              className={cn(
                "w-full cursor-pointer rounded-xl border p-3 text-left transition-colors",
                mode === "extended" && isConnected
                  ? "border-brand-primary bg-brand-soft/60"
                  : "border-border-subtle bg-surface-muted/50 hover:border-brand-primary/60 hover:bg-brand-soft/30",
              )}
            >
              <div className="text-xs font-semibold text-ink-primary">
                {t("display.extendedTitle")}
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                {t("display.extendedDesc")}
              </p>
            </button>
          </div>

          {role === "primary" && mode === "extended" && isConnected ? (
            <div className="mt-3 border-t border-border-subtle pt-3">
              <p className="mb-2 text-[11px] font-semibold text-ink-secondary">
                {t("display.sendToSecondary")}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {quickRoutes.map((item) => {
                  const isCurrentSecondary = secondaryPath === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      data-testid={`send-route-${item.path === "/" ? "home" : item.path.slice(1)}`}
                      onClick={() => sendRouteToSecondary(item.path)}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                        isCurrentSecondary
                          ? "border-brand-primary bg-brand-soft text-brand-primary"
                          : "border-border-subtle bg-surface-muted text-ink-primary hover:border-brand-primary",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {popupBlocked ? (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-500/10 px-2.5 py-2 text-[11px] font-medium text-red-600 dark:text-red-400"
            >
              {t("display.popupBlocked")}
            </p>
          ) : null}

          {isActive ? (
            <button
              type="button"
              data-testid="display-mode-disconnect-btn"
              onClick={() => {
                disconnectScreen();
                setIsOpen(false);
              }}
              className="mt-3 w-full cursor-pointer rounded-xl border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
            >
              {t("display.disconnect")}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
