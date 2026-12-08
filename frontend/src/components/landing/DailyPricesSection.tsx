import Link from "next/link";
import { ArrowRightIcon, Container } from "@/components/ui";
import type { DailyPricesSnapshot } from "@/types/landing";
import { PriceCard } from "./PriceCard";

interface DailyPricesSectionProps {
  readonly snapshot: DailyPricesSnapshot;
}

export function DailyPricesSection({ snapshot }: DailyPricesSectionProps) {
  const headingText = `${snapshot.titlePrefix} — ${snapshot.regionName} (${snapshot.observedDateLabel})`;

  return (
    <section
      id="harga-bahan"
      aria-labelledby="daily-prices-heading"
      className="pb-12 lg:pb-16"
    >
      <Container>
        <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)] sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2
              id="daily-prices-heading"
              className="text-sm font-bold tracking-tight text-ink-primary sm:text-[15px]"
            >
              {headingText}
            </h2>

            <Link
              href={snapshot.viewAllAction.href}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:text-[13px]"
            >
              <span>{snapshot.viewAllAction.label}</span>
              <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {snapshot.items.map((item) => (
              <PriceCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
