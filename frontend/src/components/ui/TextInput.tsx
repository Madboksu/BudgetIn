import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  readonly hasError?: boolean;
  readonly className?: string;
}

export function TextInput({
  hasError = false,
  className,
  ...props
}: TextInputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        "h-11 w-full rounded-xl border bg-surface-muted px-3.5 text-sm text-ink-primary",
        "placeholder:text-ink-muted/75 transition-colors duration-150",
        "focus:bg-surface focus:outline-none focus:ring-2",
        hasError
          ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
          : "border-border-subtle focus:border-brand-primary focus:ring-brand-primary/15",
        className,
      )}
      {...props}
    />
  );
}
