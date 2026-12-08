import Link from "next/link";
import { ChevronRightIcon } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export function PriceBreadcrumb() {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
      <ol className="flex items-center gap-1.5">
        <li>
          <Link
            href={ROUTES.home}
            className="transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRightIcon className="h-3.5 w-3.5 text-ink-muted/70" />
        </li>
        <li aria-current="page" className="font-medium text-ink-secondary">
          Harga Bahan Pangan
        </li>
      </ol>
    </nav>
  );
}
