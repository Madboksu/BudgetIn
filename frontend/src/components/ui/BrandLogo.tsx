import Link from "next/link";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";

interface BrandLogoProps {
  readonly className?: string;
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <Link
      href={ROUTES.home}
      className={cn(
        "inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary",
        className,
      )}
      aria-label="BudgetIN Beranda"
    >
      <span className="text-xl font-extrabold tracking-tight text-ink-primary">
        Budget<span className="text-brand-primary">IN</span>
      </span>
    </Link>
  );
}
