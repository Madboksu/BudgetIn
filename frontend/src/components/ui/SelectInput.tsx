import type { ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "./Icons";

export interface SelectInputOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectInputProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> {
  readonly options: readonly SelectInputOption[];
  readonly placeholder?: string;
  readonly leadingIcon?: ReactNode;
  readonly hasError?: boolean;
  readonly className?: string;
}

export function SelectInput({
  options,
  placeholder,
  leadingIcon,
  hasError = false,
  className,
  value,
  ...props
}: SelectInputProps) {
  const isPlaceholderSelected = !value;

  return (
    <div className="relative w-full">
      {leadingIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
        >
          {leadingIcon}
        </span>
      ) : null}

      <select
        value={value}
        aria-invalid={hasError || undefined}
        className={cn(
          "h-11 w-full cursor-pointer appearance-none rounded-xl border bg-surface-muted pr-10 text-sm transition-colors duration-150",
          leadingIcon ? "pl-10" : "pl-3.5",
          isPlaceholderSelected ? "text-ink-muted/85" : "text-ink-primary",
          "focus:bg-surface focus:outline-none focus:ring-2",
          hasError
            ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
            : "border-border-subtle focus:border-brand-primary focus:ring-brand-primary/15",
          className,
        )}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="text-ink-primary"
          >
            {option.label}
          </option>
        ))}
      </select>

      <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}
