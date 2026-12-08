import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface AuthCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly size?: "sm" | "md";
  readonly children: ReactNode;
  readonly className?: string;
}

export function AuthCard({
  title,
  subtitle,
  size = "sm",
  children,
  className,
}: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-card-heading"
      className={cn(
        "w-full rounded-2xl border border-border-subtle bg-surface p-6 shadow-[0_2px_16px_rgba(16,24,40,0.04)] sm:p-8",
        size === "sm" ? "max-w-[460px]" : "max-w-[540px]",
        className,
      )}
    >
      <header>
        <h1
          id="auth-card-heading"
          className="text-xl font-extrabold tracking-tight text-ink-primary sm:text-2xl"
        >
          {title}
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
          {subtitle}
        </p>
      </header>

      <div className="mt-6">{children}</div>
    </section>
  );
}
