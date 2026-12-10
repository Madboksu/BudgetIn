"use client";

import { MoonIcon, SunIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useLocale } from "./LocaleProvider";
import { useTheme } from "./ThemeProvider";

interface ThemeToggleProps {
  readonly className?: string;
  readonly showLabel?: boolean;
}

export function ThemeToggle({
  className,
  showLabel = false,
}: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme, isMounted } = useTheme();
  const { t } = useLocale();

  const isDark = isMounted && resolvedTheme === "dark";
  const label = isDark ? t("common.switchToLight") : t("common.switchToDark");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={cn(
        "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface-muted text-ink-primary transition-colors",
        "hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
        showLabel ? "px-3 text-xs font-semibold" : "w-9",
        className,
      )}
    >
      {isDark ? (
        <SunIcon className="h-[18px] w-[18px]" />
      ) : (
        <MoonIcon className="h-[18px] w-[18px]" />
      )}
      {showLabel ? (
        <span>{isDark ? t("common.themeLight") : t("common.themeDark")}</span>
      ) : null}
    </button>
  );
}
