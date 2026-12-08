import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "dark" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-primary text-white hover:bg-brand-primary-hover shadow-[0_1px_2px_rgba(249,91,26,0.2)]",
  dark: "bg-ink-primary text-white hover:bg-[#2a2a2e] shadow-[0_1px_2px_rgba(0,0,0,0.12)]",
  outline:
    "border border-border-strong bg-surface text-ink-primary hover:bg-surface-muted",
  ghost: "bg-transparent text-ink-secondary hover:bg-surface-muted hover:text-ink-primary",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs font-semibold rounded-lg gap-1.5",
  md: "h-10 px-5 text-sm font-semibold rounded-lg gap-2",
  lg: "h-12 px-6 text-sm font-semibold rounded-[10px] gap-2",
};

interface ButtonBaseProps {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
  readonly children: ReactNode;
}

type ButtonAsLinkProps = ButtonBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href"> & {
    readonly href: string;
  };

type ButtonAsButtonProps = ButtonBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    readonly href?: undefined;
  };

export type ButtonProps = ButtonAsLinkProps | ButtonAsButtonProps;

export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", className, children } = props;

  const composedClasses = cn(
    "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 cursor-pointer",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANT_STYLES[variant],
    SIZE_STYLES[size],
    className,
  );

  if (typeof props.href === "string") {
    const { href, variant: _v, size: _s, className: _c, children: _ch, ...linkRest } = props;
    void _v;
    void _s;
    void _c;
    void _ch;
    return (
      <Link href={href} className={composedClasses} {...linkRest}>
        {children}
      </Link>
    );
  }

  const { type = "button", variant: _v, size: _s, className: _c, children: _ch, ...buttonRest } =
    props;
  void _v;
  void _s;
  void _c;
  void _ch;

  return (
    <button type={type} className={composedClasses} {...buttonRest}>
      {children}
    </button>
  );
}
