"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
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
  ClockIcon,
  CloseIcon,
  Container,
  MapPinIcon,
  SearchIcon,
  UsersIcon,
} from "@/components/ui";
import { ApiError } from "@/lib/api/auth";
import { DEFAULT_PIHPS_PROVINCE, fetchRegions } from "@/lib/api/prices";
import {
  fetchSavedRecipes,
  removeFavoriteRecipe,
  updateFavoriteServings,
} from "@/lib/api/recipes";
import { cn } from "@/lib/cn";
import {
  formatDuration,
  formatRupiah,
  formatServings,
  formatShortDate,
} from "@/lib/format";
import { resolveRecipeThumbnail } from "@/lib/recipe-filters";
import { buildRecipeDetailPath, ROUTES } from "@/lib/routes";
import type { ApiRegion, FavoriteRecipeItem } from "@/lib/schemas";
import {
  getBudgetPlanCookieRaw,
  getBudgetPlanServerSnapshot,
  loadPreferredRegion,
  parseBudgetPlanSession,
  subscribeBudgetPlanSession,
} from "@/lib/storage";
import { SERVINGS_PRESETS } from "@/types/recipes";

function pickDefaultRegionId(
  regions: readonly ApiRegion[],
  preferredRegionId: string,
): string {
  if (preferredRegionId && regions.some((r) => r.id === preferredRegionId)) {
    return preferredRegionId;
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

export function SavedRecipesCatalog() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { locale, t } = useLocale();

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
  const [selectedRegionId, setSelectedRegionId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [reloadNonce, setReloadNonce] = useState(0);
  const [fetchState, setFetchState] = useState<{
    key: string;
    items: FavoriteRecipeItem[];
    error: string | null;
  }>({ key: "", items: [], error: null });
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [updatingServingsIds, setUpdatingServingsIds] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  // 1. Load daftar wilayah PIHPS khusus Jawa Timur
  useEffect(() => {
    let isCancelled = false;

    fetchRegions({ province: DEFAULT_PIHPS_PROVINCE })
      .then((list) => {
        if (!isCancelled) {
          setRegions(list);
        }
      })
      .catch(() => {
        // Error ditangani di fetch resep tersimpan
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const activeRegionId = useMemo(() => {
    if (selectedRegionId) {
      if (
        regions.length === 0 ||
        regions.some((region) => region.id === selectedRegionId)
      ) {
        return selectedRegionId;
      }
    }
    return pickDefaultRegionId(regions, savedPlan?.regionId ?? "");
  }, [selectedRegionId, regions, savedPlan?.regionId]);

  const requestKey = user
    ? `${user.id}|${activeRegionId}|${reloadNonce}`
    : "";

  // 2. Load daftar resep tersimpan (masing-masing menggunakan saved_servings miliknya sendiri)
  useEffect(() => {
    if (!user || !requestKey) return;

    let isCancelled = false;

    fetchSavedRecipes({
      regionId: activeRegionId || undefined,
      region: activeRegionId ? undefined : "Surabaya",
    })
      .then((res) => {
        if (!isCancelled) {
          setFetchState({ key: requestKey, items: res.data, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setFetchState({
            key: requestKey,
            items: [],
            error:
              error instanceof ApiError
                ? error.message
                : "Gagal memuat daftar resep tersimpan.",
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [user, activeRegionId, requestKey]);

  const isSettled = requestKey !== "" && fetchState.key === requestKey;
  const isLoadingList = Boolean(user) && !isSettled;
  const items = useMemo(
    () => (isSettled ? fetchState.items : []),
    [isSettled, fetchState.items],
  );
  const errorMessage = isSettled ? fetchState.error : null;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const text =
        `${item.name} ${item.description} ${item.categories.join(" ")}`.toLowerCase();
      return text.includes(q);
    });
  }, [items, searchQuery]);

  const activeRegionName = useMemo(() => {
    const found = regions.find((r) => r.id === activeRegionId);
    return found?.name ?? "Kota Surabaya";
  }, [regions, activeRegionId]);

  const handleRemoveSaved = useCallback(async (recipeId: string) => {
    setActionError(null);
    setRemovingIds((prev) =>
      prev.includes(recipeId) ? prev : [...prev, recipeId],
    );
    try {
      await removeFavoriteRecipe(recipeId);
      setFetchState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.recipe_id !== recipeId),
      }));
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Gagal menghapus resep dari daftar tersimpan.",
      );
    } finally {
      setRemovingIds((prev) => prev.filter((id) => id !== recipeId));
    }
  }, []);

  const handleChangeCardServings = useCallback(
    async (recipeId: string, nextServings: number) => {
      setActionError(null);
      setUpdatingServingsIds((prev) =>
        prev.includes(recipeId) ? prev : [...prev, recipeId],
      );
      try {
        const updated = await updateFavoriteServings({
          recipeId,
          servings: nextServings,
          regionId: activeRegionId || undefined,
          region: activeRegionId ? undefined : "Surabaya",
        });
        setFetchState((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.recipe_id === recipeId ? updated : item,
          ),
        }));
      } catch (error) {
        setActionError(
          error instanceof ApiError
            ? error.message
            : "Gagal memperbarui jumlah porsi resep.",
        );
      } finally {
        setUpdatingServingsIds((prev) => prev.filter((id) => id !== recipeId));
      }
    },
    [activeRegionId],
  );

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
                {t("recipes.savedPageTitle")}
              </h1>
              {user && isSettled ? (
                <span className="inline-flex items-center rounded-full border border-brand-border/80 bg-brand-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-brand-primary">
                  {t("recipes.savedPageCountBadge", { count: items.length })}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              {t("recipes.savedPageSubtitle")}
            </p>
          </div>

          {user ? (
            <div className="relative self-start lg:self-auto">
              <label htmlFor="saved-recipes-region" className="sr-only">
                {t("recipes.detailSelectRegionAria")}
              </label>
              <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-primary" />
              <select
                id="saved-recipes-region"
                value={activeRegionId}
                disabled={regions.length === 0}
                onChange={(event) => setSelectedRegionId(event.target.value)}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-8 pr-8 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 disabled:opacity-60"
              >
                {regions.length === 0 ? (
                  <option value="">Kota Surabaya</option>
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
          ) : null}
        </header>

        {isAuthLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-border-subtle bg-surface"
              />
            ))}
          </div>
        ) : !user ? (
          <div className="mt-6 rounded-2xl border border-dashed border-brand-border bg-surface px-6 py-14 text-center shadow-[0_1px_4px_rgba(28,25,23,0.03)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-primary">
              <BookmarkIcon filled className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-ink-primary">
              {t("recipes.savedGuestTitle")}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted sm:text-sm">
              {t("recipes.savedGuestDesc")}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                href={ROUTES.login}
                variant="primary"
                size="md"
                className="rounded-xl"
              >
                <span>{t("recipes.savedGuestSignIn")}</span>
                <ArrowRightIcon />
              </Button>
              <Button
                href={ROUTES.register}
                variant="outline"
                size="md"
                className="rounded-xl border-border-subtle"
              >
                {t("recipes.savedGuestSignUp")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {items.length > 0 ? (
              <div className="relative max-w-md">
                <label htmlFor="saved-recipes-search" className="sr-only">
                  {t("recipes.savedSearchAria")}
                </label>
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                <input
                  id="saved-recipes-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("recipes.savedSearchPlaceholder")}
                  className={cn(
                    "h-10 w-full rounded-xl border border-border-subtle bg-surface pl-10 pr-4 text-sm text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.02)]",
                    "placeholder:text-ink-muted/85 transition-colors",
                    "focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15",
                    searchQuery ? "pr-9" : "",
                  )}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("recipes.savedClearSearchAria")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {actionError ? (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                {actionError}
              </p>
            ) : null}

            {isLoadingList ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-48 animate-pulse rounded-2xl border border-border-subtle bg-surface"
                  />
                ))}
              </div>
            ) : errorMessage ? (
              <div className="rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center">
                <p className="text-sm font-bold text-red-700 dark:text-red-400">
                  {t("recipes.savedErrorTitle")}
                </p>
                <p className="mt-1 text-xs text-ink-muted">{errorMessage}</p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setReloadNonce((prev) => prev + 1)}
                  className="mt-4"
                >
                  {t("common.retry")}
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-subtle bg-surface px-6 py-14 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-primary">
                  <BookmarkIcon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-extrabold text-ink-primary">
                  {t("recipes.savedEmptyTitle")}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
                  {t("recipes.savedEmptyDesc")}
                </p>
                <div className="mt-5 flex justify-center">
                  <Button
                    href={ROUTES.recipes}
                    variant="primary"
                    size="md"
                    className="rounded-xl"
                  >
                    <span>{t("recipes.savedExploreBtn")}</span>
                    <ArrowRightIcon />
                  </Button>
                </div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center">
                <p className="text-sm font-bold text-ink-primary">
                  {t("recipes.savedNoMatchTitle")}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t("recipes.savedNoMatchDesc")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                  className="mt-4 border-border-subtle"
                >
                  {t("common.reset")}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredItems.map((item) => {
                    const cardServings =
                      item.saved_servings || item.target_servings || 2;
                    const thumbnailSrc = resolveRecipeThumbnail({
                      name: item.name,
                      categories: item.categories,
                    });
                    const detailHref = buildRecipeDetailPath(item.recipe_id, {
                      servings: cardServings,
                      regionId: activeRegionId || undefined,
                    });
                    const isRemoving = removingIds.includes(item.recipe_id);
                    const isUpdatingServings = updatingServingsIds.includes(
                      item.recipe_id,
                    );
                    const savedDateLabel = item.favorited_at
                      ? formatShortDate(item.favorited_at.slice(0, 10), locale)
                      : "";

                    return (
                      <article
                        key={item.recipe_id}
                        className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-[0_1px_4px_rgba(28,25,23,0.04)] transition-shadow duration-150 hover:shadow-md"
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                              <Image
                                src={thumbnailSrc}
                                alt={item.name}
                                width={48}
                                height={48}
                                className="h-full w-full object-cover"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                                <span className="inline-flex items-center gap-1">
                                  <ClockIcon className="h-3 w-3" />
                                  {formatDuration(
                                    item.cook_time_minutes,
                                    locale,
                                  )}
                                </span>
                                <span aria-hidden="true">•</span>
                                <span className="inline-flex items-center gap-1 font-semibold text-ink-secondary">
                                  <UsersIcon className="h-3 w-3 text-brand-primary" />
                                  {formatServings(cardServings, locale)}
                                </span>
                              </p>
                              <h2 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-snug tracking-tight text-ink-primary">
                                <Link
                                  href={detailHref}
                                  className="transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                                >
                                  {item.name}
                                </Link>
                              </h2>
                            </div>

                            <button
                              type="button"
                              disabled={isRemoving}
                              onClick={() =>
                                void handleRemoveSaved(item.recipe_id)
                              }
                              aria-label={t("recipes.unsaveRecipeAria", {
                                name: item.name,
                              })}
                              title={t("recipes.savedCardRemoveTitle")}
                              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-brand-border bg-brand-soft text-brand-primary transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-wait disabled:opacity-50 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            >
                              <BookmarkIcon filled className="h-4 w-4" />
                            </button>
                          </div>

                          {item.description ? (
                            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                              {item.description}
                            </p>
                          ) : null}

                          {/* Kontrol Porsi Khusus Kartu Ini */}
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-ink-muted">
                              {t("recipes.savedCardServingsLabel")}
                            </span>
                            <div
                              role="radiogroup"
                              aria-label={t("recipes.savedCardServingsAria", {
                                name: item.name,
                              })}
                              className="inline-flex items-center gap-0.5 rounded-lg bg-surface-muted p-0.5"
                            >
                              {SERVINGS_PRESETS.map((preset) => {
                                const isSelected = cardServings === preset.value;
                                return (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    disabled={isUpdatingServings}
                                    onClick={() => {
                                      if (!isSelected) {
                                        void handleChangeCardServings(
                                          item.recipe_id,
                                          preset.value,
                                        );
                                      }
                                    }}
                                    className={cn(
                                      "h-6 cursor-pointer rounded-md px-2 text-[11px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-60",
                                      isSelected
                                        ? "bg-brand-primary text-white shadow-xs"
                                        : "text-ink-secondary hover:text-ink-primary",
                                    )}
                                  >
                                    {preset.id}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-border-subtle/70 pt-3">
                          <div>
                            <p className="text-xs text-ink-secondary">
                              {t("recipes.cardEstimated")}{" "}
                              <strong className="font-extrabold tabular-nums text-ink-primary">
                                {isUpdatingServings
                                  ? t("common.loading")
                                  : formatRupiah(item.estimated_cost)}
                              </strong>
                            </p>
                            {savedDateLabel ? (
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {savedDateLabel}
                              </p>
                            ) : null}
                          </div>

                          <Link
                            href={detailHref}
                            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary hover:bg-brand-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                          >
                            {t("common.details")}
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <p className="text-xs text-ink-muted">
                  {t("recipes.savedPageSubtitle")} • {activeRegionName} •{" "}
                  {t("common.dataSourceLabel")} PIHPS Bank Indonesia
                </p>
              </>
            )}
          </div>
        )}
      </Container>
    </main>
  );
}
