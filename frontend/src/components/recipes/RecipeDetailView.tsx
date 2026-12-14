"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useAuth } from "@/components/auth";
import { useLocale } from "@/components/preferences";
import {
  ArrowRightIcon,
  BookmarkIcon,
  Button,
  ChevronDownIcon,
  ChevronLeftIcon,
  ClockIcon,
  Container,
  MapPinIcon,
  UsersIcon,
} from "@/components/ui";
import { ApiError } from "@/lib/api/auth";
import { DEFAULT_PIHPS_PROVINCE, fetchRegions } from "@/lib/api/prices";
import {
  addFavoriteRecipe,
  fetchRecipeDetail,
  fetchSavedRecipes,
  removeFavoriteRecipe,
  updateFavoriteServings,
} from "@/lib/api/recipes";
import { cn } from "@/lib/cn";
import { formatDuration, formatRupiah, formatServings } from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";
import { buildPriceDetailPath, ROUTES } from "@/lib/routes";
import type { ApiRegion, RecipeDetailResponse } from "@/lib/schemas";
import {
  getBudgetPlanCookieRaw,
  getBudgetPlanServerSnapshot,
  loadPreferredRegion,
  parseBudgetPlanSession,
  subscribeBudgetPlanSession,
} from "@/lib/storage";
import { SERVINGS_PRESETS } from "@/types/recipes";

function parseSteps(rawSteps: string): string[] {
  return rawSteps
    .split(/--|\r?\n/)
    .map((step) => step.trim().replace(/^\d+[.)]\s*/, ""))
    .filter(Boolean);
}

function parsePositiveInt(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 20) return null;
  return parsed;
}

function pickDefaultRegionId(
  regions: readonly ApiRegion[],
  preferredIds: readonly string[],
): string {
  for (const id of preferredIds) {
    if (id && regions.some((r) => r.id === id)) {
      return id;
    }
  }

  const savedName = loadPreferredRegion()?.toLowerCase().trim();
  if (savedName) {
    const matched = regions.find((r) =>
      r.name.toLowerCase().includes(savedName),
    );
    if (matched) return matched.id;
  }

  const surabaya = regions.find((r) =>
    r.name.toLowerCase().includes("surabaya"),
  );
  if (surabaya) return surabaya.id;

  const firstCity = regions.find((r) => r.region_level === "kabupaten_kota");
  return (firstCity ?? regions[0])?.id ?? "";
}

const SERVINGS_LABEL_KEYS: Record<string, TranslationKey> = {
  "1-2": "recipes.servings12",
  "3-4": "recipes.servings34",
  "5+": "recipes.servings5Plus",
};

export function RecipeDetailView() {
  const params = useParams<{ recipeId: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { locale, t } = useLocale();

  const recipeId = decodeURIComponent(params.recipeId ?? "");
  const queryServings = parsePositiveInt(searchParams.get("servings"));
  const queryRegionId = searchParams.get("region_id") ?? "";

  const rawSavedPlan = useSyncExternalStore(
    subscribeBudgetPlanSession,
    getBudgetPlanCookieRaw,
    getBudgetPlanServerSnapshot,
  );
  const savedPlan = useMemo(
    () => parseBudgetPlanSession(rawSavedPlan),
    [rawSavedPlan],
  );

  const [regions, setRegions] = useState<ApiRegion[]>([]);
  const [selectedServings, setSelectedServings] = useState<number | null>(
    queryServings,
  );
  const [selectedRegionId, setSelectedRegionId] = useState(queryRegionId);

  const [reloadNonce, setReloadNonce] = useState(0);
  const [fetchState, setFetchState] = useState<{
    key: string;
    detail: RecipeDetailResponse | null;
    error: string | null;
  }>({ key: "", detail: null, error: null });

  const [savedServingsMap, setSavedServingsMap] = useState<
    Record<string, number>
  >({});
  const [favMessage, setFavMessage] = useState<string | null>(null);
  const [isTogglingFav, setIsTogglingFav] = useState(false);

  // 1. Load wilayah PIHPS Jawa Timur
  useEffect(() => {
    let isCancelled = false;

    fetchRegions({ province: DEFAULT_PIHPS_PROVINCE })
      .then((list) => {
        if (!isCancelled) {
          setRegions(list);
        }
      })
      .catch(() => {
        // Error ditangani pada detail resep jika backend tidak aktif
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const activeServings = selectedServings ?? savedPlan?.servings ?? 2;
  const activeRegionId = useMemo(() => {
    if (selectedRegionId) {
      if (
        regions.length === 0 ||
        regions.some((region) => region.id === selectedRegionId)
      ) {
        return selectedRegionId;
      }
    }
    return pickDefaultRegionId(regions, [
      queryRegionId,
      savedPlan?.regionId ?? "",
    ]);
  }, [selectedRegionId, regions, queryRegionId, savedPlan?.regionId]);

  const requestKey = recipeId
    ? `${recipeId}|${activeServings}|${activeRegionId}|${reloadNonce}`
    : "";

  // 2. Fetch detail resep & perhitungan harga PIHPS asli dari backend Go
  useEffect(() => {
    if (!recipeId || !requestKey) return;

    let isCancelled = false;

    fetchRecipeDetail({
      recipeId,
      servings: activeServings,
      regionId: activeRegionId || undefined,
    })
      .then((data) => {
        if (!isCancelled) {
          setFetchState({ key: requestKey, detail: data, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setFetchState({
            key: requestKey,
            detail: null,
            error:
              error instanceof ApiError
                ? error.message
                : "Gagal mengambil detail resep dari server.",
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [recipeId, activeServings, activeRegionId, requestKey]);

  // 3. Sinkronkan status favorit & porsi tersimpan jika user sudah login
  useEffect(() => {
    if (!user) return;

    let isCancelled = false;
    fetchSavedRecipes()
      .then((res) => {
        if (!isCancelled) {
          const map: Record<string, number> = {};
          for (const item of res.data) {
            map[item.recipe_id] = item.saved_servings || item.target_servings || 2;
          }
          setSavedServingsMap(map);
        }
      })
      .catch(() => {
        // Abaikan jika gagal memeriksa status favorit
      });

    return () => {
      isCancelled = true;
    };
  }, [user]);

  const isSettled = requestKey !== "" && fetchState.key === requestKey;
  const isLoading = !isSettled;
  const detail = isSettled ? fetchState.detail : null;
  const errorMessage = isSettled ? fetchState.error : null;

  const savedServingsForThis =
    recipeId !== "" ? savedServingsMap[recipeId] : undefined;
  const isFavorited = savedServingsForThis !== undefined;
  const hasUnsavedServingsChange =
    isFavorited && savedServingsForThis !== activeServings;
  const steps = detail ? parseSteps(detail.recipe.steps) : [];
  const matchedPihpsCount = detail
    ? detail.ingredients.filter((item) => item.estimated_price > 0).length
    : 0;

  const activeBudget = savedPlan?.budget ?? 0;
  const budgetDiff =
    detail && activeBudget > 0 ? activeBudget - detail.estimated_cost : null;

  async function handleToggleFavorite() {
    if (!recipeId) return;
    if (!user) {
      setFavMessage(
        "Silakan masuk akun terlebih dahulu untuk menyimpan resep ke favorit.",
      );
      return;
    }

    setIsTogglingFav(true);
    setFavMessage(null);
    try {
      if (isFavorited) {
        await removeFavoriteRecipe(recipeId);
        setSavedServingsMap((prev) => {
          const next = { ...prev };
          delete next[recipeId];
          return next;
        });
      } else {
        await addFavoriteRecipe(recipeId, activeServings);
        setSavedServingsMap((prev) => ({
          ...prev,
          [recipeId]: activeServings,
        }));
      }
    } catch (error) {
      setFavMessage(
        error instanceof ApiError
          ? error.message
          : "Gagal memperbarui status favorit.",
      );
    } finally {
      setIsTogglingFav(false);
    }
  }

  async function handleUpdateSavedServings() {
    if (!recipeId || !user || !isFavorited) return;

    setIsTogglingFav(true);
    setFavMessage(null);
    try {
      const updated = await updateFavoriteServings({
        recipeId,
        servings: activeServings,
        regionId: activeRegionId || undefined,
      });
      setSavedServingsMap((prev) => ({
        ...prev,
        [recipeId]: updated.saved_servings || activeServings,
      }));
      setFavMessage(
        t("recipes.detailUpdatedServingsMsg", {
          servings: formatServings(activeServings, locale),
        }),
      );
    } catch (error) {
      setFavMessage(
        error instanceof ApiError
          ? error.message
          : "Gagal memperbarui porsi tersimpan.",
      );
    } finally {
      setIsTogglingFav(false);
    }
  }

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        {/* Tombol kembali ringkas (tanpa breadcrumb) */}
        <div className="mb-5">
          <Link
            href={ROUTES.recipes}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>{t("recipes.detailBack")}</span>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="h-36 animate-pulse rounded-2xl border border-border-subtle bg-surface lg:col-span-8" />
              <div className="h-36 animate-pulse rounded-2xl border border-border-subtle bg-surface lg:col-span-4" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-80 animate-pulse rounded-2xl border border-border-subtle bg-surface lg:col-span-7" />
              <div className="h-80 animate-pulse rounded-2xl border border-border-subtle bg-surface lg:col-span-5" />
            </div>
          </div>
        ) : errorMessage || !detail ? (
          <div className="rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
            <h1 className="text-lg font-extrabold text-ink-primary">
              {t("recipes.detailErrorTitle")}
            </h1>
            <p className="mt-1.5 text-xs text-ink-muted">
              {errorMessage || t("recipes.detailErrorNotFound")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setReloadNonce((prev) => prev + 1)}
              >
                {t("common.retry")}
              </Button>
              <Link
                href={ROUTES.recipes}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-border-subtle bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary"
              >
                {t("recipes.detailViewAll")}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Baris Header: Judul + Kontrol Porsi & Wilayah (Kiri) | Ringkasan Biaya & Favorit (Kanan) */}
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
              <section className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] sm:p-6 lg:col-span-8">
                <div>
                  {detail.categories.length > 0 ? (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {detail.categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center rounded-full border border-brand-border/70 bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
                    {detail.recipe.name}
                  </h1>

                  {detail.recipe.description ? (
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                      {detail.recipe.description}
                    </p>
                  ) : null}
                </div>

                {/* Strip Meta: Durasi + Pilih Porsi + Pilih Wilayah Jawa Timur */}
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border-subtle/80 pt-4">
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-surface-muted px-3 text-xs font-semibold text-ink-secondary">
                    <ClockIcon className="h-3.5 w-3.5 text-brand-primary" />
                    {formatDuration(detail.recipe.cook_time_minutes, locale)}
                  </span>

                  {/* Pilih Porsi */}
                  <div
                    role="radiogroup"
                    aria-label={t("recipes.detailAdjustServingsAria")}
                    className="inline-flex items-center gap-1 rounded-xl bg-surface-muted p-1"
                  >
                    <UsersIcon className="ml-2 h-3.5 w-3.5 text-ink-muted" />
                    {SERVINGS_PRESETS.map((preset) => {
                      const isSelected = activeServings === preset.value;
                      const labelKey = SERVINGS_LABEL_KEYS[preset.id];
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setSelectedServings(preset.value)}
                          className={cn(
                            "h-7 cursor-pointer rounded-lg px-2.5 text-xs font-semibold transition-colors",
                            isSelected
                              ? "bg-brand-primary text-white shadow-xs"
                              : "text-ink-secondary hover:text-ink-primary",
                          )}
                        >
                          {labelKey ? t(labelKey) : preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Pilih Wilayah PIHPS Jawa Timur */}
                  <div className="relative">
                    <label
                      htmlFor="recipe-detail-region-select"
                      className="sr-only"
                    >
                      {t("recipes.detailSelectRegionAria")}
                    </label>
                    <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-primary" />
                    <select
                      id="recipe-detail-region-select"
                      value={activeRegionId}
                      disabled={regions.length === 0}
                      onChange={(event) =>
                        setSelectedRegionId(event.target.value)
                      }
                      className="h-9 cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-8 pr-8 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 disabled:opacity-60"
                    >
                      {regions.length === 0 ? (
                        <option value="">
                          {detail.region?.name ?? "Kota Surabaya"}
                        </option>
                      ) : (
                        regions.map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.region_level === "provinsi"
                              ? `${region.name} (${t("prices.provinceAvgSuffix")})`
                              : region.name}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                  </div>
                </div>
              </section>

              {/* Kartu Estimasi Biaya & Simpan Favorit */}
              <aside className="flex flex-col justify-between rounded-2xl border border-brand-border/80 bg-brand-soft/65 p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] sm:p-6 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-secondary">
                      {t("recipes.detailEstimatedCost", {
                        servings: formatServings(detail.target_servings, locale),
                      })}
                    </p>
                    <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[10px] font-semibold text-ink-secondary">
                      {detail.sumber_harga}
                    </span>
                  </div>

                  <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-ink-primary">
                    {formatRupiah(detail.estimated_cost)}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {budgetDiff !== null ? (
                      budgetDiff >= 0 ? (
                        <span className="inline-flex items-center rounded-full bg-status-down-bg px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-status-down-ink">
                          {t("recipes.detailBudgetSave", {
                            amount: formatRupiah(budgetDiff),
                          })}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-status-up-bg px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-status-up-ink">
                          {t("recipes.detailBudgetOver", {
                            amount: formatRupiah(Math.abs(budgetDiff)),
                          })}
                        </span>
                      )
                    ) : null}

                    <span className="text-[11px] text-ink-muted">
                      {t("recipes.detailMatchedSummary", {
                        matched: matchedPihpsCount,
                        total: detail.ingredients.length,
                      })}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  {user ? (
                    <>
                      <Button
                        type="button"
                        variant={isFavorited ? "primary" : "outline"}
                        size="md"
                        disabled={isTogglingFav}
                        onClick={() => void handleToggleFavorite()}
                        className={cn(
                          "w-full rounded-xl",
                          !isFavorited ? "border-border-subtle bg-surface" : "",
                        )}
                      >
                        <BookmarkIcon
                          filled={isFavorited}
                          className="h-4 w-4"
                        />
                        <span>
                          {isFavorited
                            ? t("recipes.detailSavedWithServings", {
                                servings: formatServings(
                                  savedServingsForThis,
                                  locale,
                                ),
                              })
                            : t("recipes.detailSaveWithServings", {
                                servings: formatServings(activeServings, locale),
                              })}
                        </span>
                      </Button>

                      {hasUnsavedServingsChange ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isTogglingFav}
                          onClick={() => void handleUpdateSavedServings()}
                          className="w-full rounded-xl border-brand-border bg-surface text-brand-primary hover:bg-brand-soft"
                        >
                          {t("recipes.detailUpdateSavedServings", {
                            servings: formatServings(activeServings, locale),
                          })}
                        </Button>
                      ) : null}

                      {isFavorited ? (
                        <Link
                          href={ROUTES.savedRecipes}
                          className="inline-flex w-full items-center justify-center gap-1 pt-1 text-xs font-semibold text-brand-primary hover:underline"
                        >
                          <span>{t("recipes.detailViewSavedAll")}</span>
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </>
                  ) : (
                    <Link
                      href={ROUTES.login}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                    >
                      <BookmarkIcon className="h-4 w-4 text-brand-primary" />
                      <span>{t("recipes.detailLoginToSave")}</span>
                    </Link>
                  )}

                  {favMessage ? (
                    <p
                      role="status"
                      className="rounded-xl border border-brand-border bg-surface px-3 py-2 text-[11px] font-medium text-brand-primary"
                    >
                      {favMessage}
                    </p>
                  ) : null}
                </div>
              </aside>
            </div>

            {/* Baris Konten: Rincian Bahan (Kiri) + Langkah Memasak (Kanan) */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-[0_1px_4px_rgba(28,25,23,0.04)] lg:col-span-7">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-ink-primary">
                      {t("recipes.detailIngredientsHeading", {
                        count: detail.ingredients.length,
                      })}
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {t("recipes.detailIngredientsSub", {
                        servings: formatServings(detail.target_servings, locale),
                        region: detail.region?.name ?? "Jawa Timur",
                      })}
                    </p>
                  </div>
                </header>

                <ul className="divide-y divide-border-subtle/80">
                  {detail.ingredients.map((item, idx) => {
                    const hasPihpsLink =
                      Boolean(item.ingredient_id) && item.estimated_price > 0;
                    const priceDetailHref = hasPihpsLink
                      ? buildPriceDetailPath(
                          item.ingredient_id,
                          detail.region?.id || activeRegionId || undefined,
                        )
                      : null;

                    return (
                      <li
                        key={`${item.raw_name}-${idx}`}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-surface-muted/40 sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-primary">
                            {item.raw_name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                            <span className="tabular-nums">
                              {item.scaled_quantity} {item.unit}
                            </span>
                            <span aria-hidden="true">•</span>
                            {item.match_status === "pantry_staple" ? (
                              <span>{t("recipes.detailPantryStaple")}</span>
                            ) : priceDetailHref ? (
                              <Link
                                href={priceDetailHref}
                                className="inline-flex items-center gap-0.5 font-semibold text-brand-primary hover:underline"
                              >
                                <span>{t("recipes.detailPihpsPrice")}</span>
                                <ArrowRightIcon className="h-3 w-3" />
                              </Link>
                            ) : (
                              <span>{t("recipes.detailNonPihps")}</span>
                            )}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 text-sm font-bold tabular-nums",
                            item.estimated_price > 0
                              ? "text-ink-primary"
                              : "text-ink-muted",
                          )}
                        >
                          {item.estimated_price > 0
                            ? formatRupiah(item.estimated_price)
                            : "-"}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <footer className="flex items-center justify-between border-t border-border-subtle bg-surface-muted/60 px-5 py-3.5 sm:px-6">
                  <span className="text-xs font-bold text-ink-secondary">
                    {t("recipes.detailTotalEstimated")}
                  </span>
                  <span className="text-base font-extrabold tabular-nums text-ink-primary">
                    {formatRupiah(detail.estimated_cost)}
                  </span>
                </footer>
              </section>

              <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] sm:p-6 lg:col-span-5">
                <h2 className="text-base font-extrabold tracking-tight text-ink-primary">
                  {t("recipes.detailStepsHeading")}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {t("recipes.detailStepsSub", { name: detail.recipe.name })}
                </p>

                {steps.length > 0 ? (
                  <ol className="mt-4 space-y-3.5 text-sm leading-relaxed text-ink-secondary">
                    {steps.map((step, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold tabular-nums text-brand-primary">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-4 rounded-xl bg-surface-muted/60 px-4 py-4 text-xs text-ink-muted">
                    {t("recipes.detailStepsEmpty")}
                  </p>
                )}
              </section>
            </div>
          </div>
        )}
      </Container>
    </main>
  );
}
