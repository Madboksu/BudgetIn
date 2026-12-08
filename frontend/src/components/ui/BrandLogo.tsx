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
        "inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
        className,
      )}
      aria-label="BudgetIN Beranda"
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-primary text-base font-extrabold tracking-tight text-white shadow-xs"
      >
        B
      </span>
      <span className="text-[19px] font-extrabold tracking-tight text-ink-primary">
        Budget<span className="ml-0.5 text-brand-primary">IN</span>
      </span>
    </Link>
  );
}
