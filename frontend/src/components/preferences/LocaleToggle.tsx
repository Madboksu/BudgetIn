"use client";

import { GlobeIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";
import { useLocale } from "./LocaleProvider";

interface LocaleToggleProps {
  readonly className?: string;
}

const LOCALE_LABELS: Record<Locale, string> = {
  id: "ID",
  en: "EN",
};

export function LocaleToggle({ className }: LocaleToggleProps) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      role="group"
      aria-label={t("common.languageLabel")}
      className={cn(
        "inline-flex h-9 items-center rounded-full border border-border-subtle bg-surface-muted p-0.5 text-xs font-semibold",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-center pl-2 pr-1 text-ink-muted"
      >
        <GlobeIcon className="h-3.5 w-3.5" />
      </span>

      {SUPPORTED_LOCALES.map((option) => {
        const isActive = locale === option;
        const languageName =
          option === "id" ? t("common.indonesian") : t("common.english");

        return (
          <button
            key={option}
            type="button"
            onClick={() => setLocale(option)}
            aria-pressed={isActive}
            aria-label={t("common.switchLanguageAria", {
              language: languageName,
            })}
            title={languageName}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-2 text-[11px] font-bold tracking-wide transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
              isActive
                ? "bg-surface text-brand-primary shadow-xs"
                : "text-ink-muted hover:text-ink-primary",
            )}
          >
            {LOCALE_LABELS[option]}
          </button>
        );
      })}
    </div>
  );
}
