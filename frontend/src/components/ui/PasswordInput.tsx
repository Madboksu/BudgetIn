"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useLocale } from "@/components/preferences";
import { cn } from "@/lib/cn";
import { EyeIcon, EyeOffIcon } from "./Icons";

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> {
  readonly hasError?: boolean;
  readonly showTextLabel?: boolean;
  readonly className?: string;
}

export function PasswordInput({
  hasError = false,
  showTextLabel = false,
  className,
  ...props
}: PasswordInputProps) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative w-full">
      <input
        type={visible ? "text" : "password"}
        aria-invalid={hasError || undefined}
        className={cn(
          "h-11 w-full rounded-xl border bg-surface-muted px-3.5 text-sm text-ink-primary",
          showTextLabel ? "pr-28" : "pr-11",
          "placeholder:text-ink-muted/75 transition-colors duration-150",
          "focus:bg-surface focus:outline-none focus:ring-2",
          hasError
            ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
            : "border-border-subtle focus:border-brand-primary focus:ring-brand-primary/15",
          className,
        )}
        {...props}
      />

      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={
          visible ? t("common.hidePasswordAria") : t("common.showPasswordAria")
        }
        aria-pressed={visible}
        className={cn(
          "absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors cursor-pointer",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
          showTextLabel
            ? "text-brand-primary hover:bg-brand-soft"
            : "text-ink-muted hover:bg-border-subtle/50 hover:text-ink-primary",
        )}
      >
        {visible ? <EyeOffIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
        {showTextLabel ? (
          <span>
            {visible ? t("common.hidePassword") : t("common.showPassword")}
          </span>
        ) : null}
      </button>
    </div>
  );
}
