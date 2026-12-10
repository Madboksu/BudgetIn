"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/preferences";
import { ArrowRightIcon, Container, MapPinIcon } from "@/components/ui";
import { fetchLatestPrices, isLiveScrapedPrice } from "@/lib/api/prices";
import {
  formatPriceUnit,
  formatShortDate,
  resolveIngredientImage,
} from "@/lib/format";
import type { LatestPriceItem } from "@/lib/schemas";
import { loadPreferredRegion } from "@/lib/storage";
import type {
  IngredientMarketItem,
  IngredientPricesSectionData,
} from "@/types/landing";
import { IngredientPriceCard } from "./IngredientPriceCard";

interface IngredientPricesSectionProps {
  readonly data: IngredientPricesSectionData;
}

const STAPLE_KEYWORDS = [
  "beras",
  "telur",
  "daging ayam",
  "cabai rawit",
  "minyak goreng",
];

function selectFeaturedStaples(
  items: readonly LatestPriceItem[],
): LatestPriceItem[] {
  const picked: LatestPriceItem[] = [];
  const usedIds = new Set<string>();

  for (const keyword of STAPLE_KEYWORDS) {
    const match = items.find(
      (item) =>
        !usedIds.has(item.ingredient_id) &&
        item.ingredient_name.toLowerCase().includes(keyword),
    );
    if (match) {
      picked.push(match);
      usedIds.add(match.ingredient_id);
    }
  }

  for (const item of items) {
    if (picked.length >= 5) break;
    if (!usedIds.has(item.ingredient_id)) {
      picked.push(item);
      usedIds.add(item.ingredient_id);
    }
  }

  return picked.slice(0, 5);
}

function mapLiveItemToCard(item: LatestPriceItem): IngredientMarketItem {
  return {
    id: `${item.ingredient_id}-${item.region_id}`,
    name: item.ingredient_name,
    unitLabel: formatPriceUnit(item.price_quantity, item.price_unit),
    price: item.price,
    deltaStatus: "stable",
    deltaAmount: 0,
    imageSrc: resolveIngredientImage(item.ingredient_name),
    imageAlt: `Ilustrasi ${item.ingredient_name}`,
  };
}

interface LivePricesState {
  readonly regionName: string;
  readonly observedDateRaw: string | null;
  readonly items: readonly IngredientMarketItem[];
  readonly isLive: boolean;
}

export function IngredientPricesSection({
  data,
}: IngredientPricesSectionProps) {
  const { locale, t } = useLocale();
  const [liveState, setLiveState] = useState<LivePricesState | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const preferred = loadPreferredRegion() ?? "Surabaya";

    fetchLatestPrices({ region: preferred })
      .then((res) => {
        if (isCancelled) return;
        if (res.data.length === 0) {
          return fetchLatestPrices({ region: "Surabaya" });
        }
        return res;
      })
      .then((res) => {
        if (isCancelled || !res) return;

        const liveOnly = res.data.filter(isLiveScrapedPrice);
        if (liveOnly.length === 0) return;

        const firstRegionName = liveOnly[0].region_name;
        const singleRegionItems = liveOnly.filter(
          (item) => item.region_name === firstRegionName,
        );
        const featured = selectFeaturedStaples(
          singleRegionItems.length > 0 ? singleRegionItems : liveOnly,
        );

        setLiveState({
          regionName: firstRegionName,
          observedDateRaw: featured[0]?.observed_date ?? null,
          items: featured.map(mapLiveItemToCard),
          isLive: true,
        });
      })
      .catch(() => {
        // Fallback halus ke data preview jika backend belum dinyalakan
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const displayRegion = liveState?.regionName ?? data.regionName;
  const displaySubtitle = liveState
    ? t("landing.pricesSubtitleLive", {
        date: liveState.observedDateRaw
          ? formatShortDate(liveState.observedDateRaw, locale)
          : t("common.today"),
      })
    : t("landing.pricesSubtitleFallback");
  const displayItems = liveState?.items ?? data.items;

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
                {t("landing.pricesTitle")} ({displayRegion})
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">{displaySubtitle}</p>
          </div>

          <Link
            href={data.viewAllAction.href}
            className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:text-sm"
          >
            <span>{t("landing.pricesViewAll")}</span>
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {displayItems.map((item) => (
            <IngredientPriceCard
              key={item.id}
              item={item}
              badgeText={liveState?.isLive ? t("common.liveBadge") : undefined}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
