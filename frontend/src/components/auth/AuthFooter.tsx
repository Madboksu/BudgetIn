import Link from "next/link";
import { ROUTES } from "@/lib/routes";

interface AuthFooterProps {
  readonly promptText: string;
  readonly actionLabel: string;
  readonly actionHref: string;
  readonly backHomeLabel: string;
}

export function AuthFooter({
  promptText,
  actionLabel,
  actionHref,
  backHomeLabel,
}: AuthFooterProps) {
  return (
    <footer className="mt-6 border-t border-border-subtle pt-5 text-center">
      <p className="text-sm text-ink-secondary">
        {promptText}{" "}
        <Link
          href={actionHref}
          className="font-semibold text-brand-primary underline-offset-4 transition-colors hover:text-brand-primary-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          {actionLabel}
        </Link>
      </p>

      <p className="mt-2.5">
        <Link
          href={ROUTES.home}
          className="text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          {backHomeLabel}
        </Link>
      </p>
    </footer>
  );
}
