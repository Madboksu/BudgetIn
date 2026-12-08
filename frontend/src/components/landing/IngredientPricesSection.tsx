import Link from "next/link";
import { ArrowRightIcon, Container, MapPinIcon } from "@/components/ui";
import type { IngredientPricesSectionData } from "@/types/landing";
import { IngredientPriceCard } from "./IngredientPriceCard";

interface IngredientPricesSectionProps {
  readonly data: IngredientPricesSectionData;
}

export function IngredientPricesSection({ data }: IngredientPricesSectionProps) {
  return (
    <section
      id="harga-bahan"
      aria-labelledby="ingredient-prices-heading"
      className="py-6 sm:py-8"
    >
      <Container>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="ingredient-prices-heading"
              className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl"
            >
              <MapPinIcon className="h-5 w-5 text-ink-primary" />
              <span>
                {data.title} ({data.regionName})
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">{data.subtitle}</p>
          </div>

          <Link
            href={data.viewAllAction.href}
            className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:text-sm"
          >
            <span>{data.viewAllAction.label}</span>
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {data.items.map((item) => (
            <IngredientPriceCard key={item.id} item={item} />
          ))}
        </div>
      </Container>
    </section>
  );
}
