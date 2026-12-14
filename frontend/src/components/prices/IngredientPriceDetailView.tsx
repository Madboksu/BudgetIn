"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "@/components/preferences";
import { Button, Container } from "@/components/ui";
import { ApiError } from "@/lib/api/auth";
import { fetchPriceHistory, fetchRegions } from "@/lib/api/prices";
import { fetchRecommendedRecipes } from "@/lib/api/recipes";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/config";
import type { PriceHistoryResponse, RecommendedRecipe } from "@/lib/schemas";
import type { PriceDeltaStatus } from "@/types/landing";
import { PriceDetailHeader } from "./PriceDetailHeader";
import { PriceStatsGrid } from "./PriceStatsGrid";
import { PriceTrendChart } from "./PriceTrendChart";
import { RelatedRecipesCard } from "./RelatedRecipesCard";

const statDateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  id: new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }),
  en: new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
  }),
};

function formatStatDate(dateStr: string, locale: Locale): string {
  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr,
  );
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return statDateFormatters[locale].format(parsed);
}

function extractShortIngredientKeyword(name: string, category: string): string {
  const cleanCategory = category.trim();
  if (cleanCategory) return cleanCategory;

  const words = name.trim().split(/\s+/);
  return words.slice(0, 2).join(" ") || name;
}

export function IngredientPriceDetailView() {
  const { locale, t } = useLocale();
  const params = useParams<{ ingredientId: string }>();
  const searchParams = useSearchParams();

  const ingredientId = params.ingredientId;
  const queryRegionId = searchParams.get("region_id") ?? "";

  const [resolvedRegionId, setResolvedRegionId] = useState(queryRegionId);
  const [selectedDays, setSelectedDays] = useState(30);
  const [historyData, setHistoryData] = useState<PriceHistoryResponse | null>(
    null,
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [relatedRecipes, setRelatedRecipes] = useState<RecommendedRecipe[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);

  const activeRegionId = queryRegionId || resolvedRegionId;

  // Jika URL tidak menyertakan region_id, pilih Kota Surabaya atau wilayah pertama secara otomatis
  useEffect(() => {
    if (queryRegionId) return;

    let isCancelled = false;
    fetchRegions()
      .then((regions) => {
        if (isCancelled || regions.length === 0) return;
        const surabaya = regions.find((r) =>
          r.name.toLowerCase().includes("surabaya"),
        );
        const fallback =
          surabaya ??
          regions.find((r) => r.region_level === "kabupaten_kota") ??
          regions[0];
        setResolvedRegionId(fallback.id);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Gagal menentukan wilayah default.",
        );
        setIsLoadingHistory(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [queryRegionId, reloadNonce]);

  // Fetch penuh 90 hari sekali saja; ganti tab 7 Hari / 1 Bulan / 3 Bulan langsung dipotong di memori (0 ms!)
  useEffect(() => {
    if (!ingredientId || !activeRegionId) return;

    let isCancelled = false;

    fetchPriceHistory({
      ingredientId,
      regionId: activeRegionId,
      days: 90,
    })
      .then((data) => {
        if (isCancelled) return;
        setHistoryData(data);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setHistoryData(null);
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Gagal memuat detail riwayat harga dari backend.",
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [ingredientId, activeRegionId, reloadNonce]);

  const recipeKeyword = useMemo(() => {
    if (!historyData) return "";
    const shortName = extractShortIngredientKeyword(
      historyData.ingredient.name,
      historyData.ingredient.category,
    );
    return shortName.split(/\s+/)[0] ?? shortName;
  }, [historyData]);

  // Fetch 3 rekomendasi resep hemat yang relevan dengan bahan ini
  useEffect(() => {
    if (!recipeKeyword || !activeRegionId) return;

    let isCancelled = false;

    fetchRecommendedRecipes({
      search: recipeKeyword,
      regionId: activeRegionId,
      limit: 3,
    })
      .then((res) => {
        if (isCancelled) return;
        if (res.data.length > 0) {
          setRelatedRecipes(res.data);
          return;
        }
        // Fallback: tampilkan 3 resep termurah di wilayah tersebut
        return fetchRecommendedRecipes({
          regionId: activeRegionId,
          limit: 3,
        }).then((fallbackRes) => {
          if (!isCancelled) {
            setRelatedRecipes(fallbackRes.data);
          }
        });
      })
      .catch(() => {
        if (!isCancelled) {
          setRelatedRecipes([]);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingRecipes(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [recipeKeyword, activeRegionId]);

  const visibleHistory = useMemo(() => {
    const allPoints = historyData?.history ?? [];
    if (allPoints.length === 0 || selectedDays >= 90) {
      return allPoints;
    }

    const latestDateStr = allPoints[allPoints.length - 1].date;
    const latestTime = new Date(`${latestDateStr}T00:00:00Z`).getTime();
    if (Number.isNaN(latestTime)) {
      return allPoints;
    }

    const cutoffMs = latestTime - selectedDays * 24 * 60 * 60 * 1000;
    const sliced = allPoints.filter((pt) => {
      const ptMs = new Date(`${pt.date}T00:00:00Z`).getTime();
      return !Number.isNaN(ptMs) && ptMs >= cutoffMs;
    });

    return sliced.length > 0 ? sliced : allPoints.slice(-1);
  }, [historyData, selectedDays]);

  const computedStats = useMemo(() => {
    const points = visibleHistory;
    if (points.length === 0) {
      return {
        currentPrice: 0,
        latestDate: null as string | null,
        unitQuantity: 1,
        unitLabel: historyData?.ingredient.base_unit || "kg",
        highestPrice: 0,
        highestDate: "-",
        lowestPrice: 0,
        lowestDate: "-",
        averagePrice: 0,
        deltaStatus: "stable" as PriceDeltaStatus,
        deltaAmount: 0,
        deltaPercent: 0,
      };
    }

    let highest = points[0];
    let lowest = points[0];
    let sum = 0;

    for (const pt of points) {
      if (pt.price > highest.price) highest = pt;
      if (pt.price < lowest.price) lowest = pt;
      sum += pt.price;
    }

    const first = points[0];
    const latest = points[points.length - 1];
    const diff = latest.price - first.price;
    const pct = first.price > 0 ? (diff / first.price) * 100 : 0;

    const deltaStatus: PriceDeltaStatus =
      diff < 0 ? "down" : diff > 0 ? "up" : "stable";

    return {
      currentPrice: latest.price,
      latestDate: latest.date,
      unitQuantity: latest.quantity || 1,
      unitLabel: latest.unit || historyData?.ingredient.base_unit || "kg",
      highestPrice: highest.price,
      highestDate: formatStatDate(highest.date, locale),
      lowestPrice: lowest.price,
      lowestDate: formatStatDate(lowest.date, locale),
      averagePrice: Math.round(sum / points.length),
      deltaStatus,
      deltaAmount: Math.abs(diff),
      deltaPercent: pct,
    };
  }, [visibleHistory, historyData, locale]);

  const rangeOptions = useMemo(
    () => [
      { days: 7, label: t("prices.detailRange7"), avgLabel: t("prices.detailAvg7") },
      { days: 30, label: t("prices.detailRange30"), avgLabel: t("prices.detailAvg30") },
      { days: 90, label: t("prices.detailRange90"), avgLabel: t("prices.detailAvg90") },
    ],
    [t],
  );

  const activeRange =
    rangeOptions.find((opt) => opt.days === selectedDays) ?? rangeOptions[1];

  const handleRetry = useCallback(() => {
    setErrorMessage(null);
    setIsLoadingHistory(true);
    setReloadNonce((prev) => prev + 1);
  }, []);

  if (isLoadingHistory && !historyData) {
    return (
      <main className="flex-1 py-8 sm:py-10">
        <Container className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-24 animate-pulse rounded-2xl bg-surface-muted lg:col-span-8" />
            <div className="h-24 animate-pulse rounded-2xl bg-surface-muted lg:col-span-4" />
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-[420px] animate-pulse rounded-2xl bg-surface-muted lg:col-span-8" />
            <div className="h-[320px] animate-pulse rounded-2xl bg-surface-muted lg:col-span-4" />
          </div>
        </Container>
      </main>
    );
  }

  if (errorMessage || !historyData) {
    return (
      <main className="flex-1 py-12">
        <Container>
          <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-surface p-8 text-center shadow-xs">
            <h1 className="text-base font-bold text-ink-primary">
              {t("prices.detailErrorTitle")}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {errorMessage ?? t("prices.detailErrorFallback")}
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleRetry}
              className="mt-5"
            >
              {t("common.retry")}
            </Button>
          </div>
        </Container>
      </main>
    );
  }

  const shortIngredientLabel = extractShortIngredientKeyword(
    historyData.ingredient.name,
    historyData.ingredient.category,
  );

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        <PriceDetailHeader
          ingredientName={historyData.ingredient.name}
          regionName={historyData.region.name}
          sourceName={historyData.sumber}
          latestDate={computedStats.latestDate}
          currentPrice={computedStats.currentPrice}
          unitQuantity={computedStats.unitQuantity}
          unitLabel={computedStats.unitLabel}
          deltaStatus={computedStats.deltaStatus}
          deltaAmount={computedStats.deltaAmount}
          deltaPercent={computedStats.deltaPercent}
        />

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Grafik Tren & 4 Kartu Statistik */}
          <section
            aria-labelledby="price-trend-heading"
            className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] sm:p-6 lg:col-span-8"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2
                id="price-trend-heading"
                className="text-base font-extrabold tracking-tight text-ink-primary sm:text-lg"
              >
                {t("prices.detailTrendHeading")}
              </h2>

              <div
                role="tablist"
                aria-label={t("prices.detailRangeAria")}
                className="flex flex-wrap items-center gap-1.5"
              >
                {rangeOptions.map((option) => {
                  const isActive = option.days === selectedDays;
                  return (
                    <button
                      key={option.days}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedDays(option.days)}
                      className={cn(
                        "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                        isActive
                          ? "border-brand-primary bg-brand-primary text-white shadow-xs"
                          : "border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft/50 hover:text-ink-primary",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              {isLoadingHistory ? (
                <div className="h-[270px] animate-pulse rounded-xl bg-surface-muted" />
              ) : (
                <PriceTrendChart
                  ingredientName={historyData.ingredient.name}
                  history={visibleHistory}
                />
              )}
            </div>

            <PriceStatsGrid
              currentPrice={computedStats.currentPrice}
              highestPrice={computedStats.highestPrice}
              highestDate={computedStats.highestDate}
              lowestPrice={computedStats.lowestPrice}
              lowestDate={computedStats.lowestDate}
              averagePrice={computedStats.averagePrice}
              averageLabel={activeRange.avgLabel}
              deltaStatus={computedStats.deltaStatus}
              deltaPercent={computedStats.deltaPercent}
            />
          </section>

          {/* Kolom Kanan: Rekomendasi Menu (tanpa gambar) */}
          <div className="lg:col-span-4">
            <RelatedRecipesCard
              ingredientLabel={shortIngredientLabel}
              regionId={activeRegionId}
              recipes={relatedRecipes}
              isLoading={isLoadingRecipes}
            />
          </div>
        </div>

        <aside className="mt-5 rounded-xl border border-border-subtle/80 bg-surface-muted/60 px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
          <p>
            <strong className="font-semibold text-ink-secondary">
              {t("common.dataSourceLabel")}
            </strong>{" "}
            {historyData.sumber}. {historyData.disclaimer}
          </p>
        </aside>
      </Container>
    </main>
  );
}
