"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useAuth } from "@/components/auth";
import { PricesPagination } from "@/components/prices";
import {
  ArrowRightIcon,
  Button,
  ChevronDownIcon,
  CloseIcon,
  Container,
  MapPinIcon,
  SearchIcon,
  UsersIcon,
} from "@/components/ui";
import { ApiError } from "@/lib/api/auth";
import { DEFAULT_PIHPS_PROVINCE, fetchRegions } from "@/lib/api/prices";
import {
  addFavoriteRecipe,
  fetchFavoriteRecipeIds,
  fetchRecommendedRecipes,
  removeFavoriteRecipe,
  type RecipeSortId,
} from "@/lib/api/recipes";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import {
  formatServingsRangeLabel,
  matchesRecipeFilters,
} from "@/lib/recipe-filters";
import { ROUTES } from "@/lib/routes";
import type { ApiRegion, RecommendedRecipe } from "@/lib/schemas";
import {
  getBudgetPlanCookieRaw,
  getBudgetPlanServerSnapshot,
  loadPreferredRegion,
  parseBudgetPlanSession,
  saveBudgetPlanSession,
  savePreferredRegion,
  subscribeBudgetPlanSession,
} from "@/lib/storage";
import {
  COOKING_STYLE_OPTIONS,
  FLAVOR_PROFILE_OPTIONS,
  MAIN_INGREDIENT_OPTIONS,
  PLANNER_PREFERENCES,
  RECIPE_SORT_OPTIONS,
  RECIPES_PER_PAGE,
  type BudgetPlanState,
  type RecipeSidebarFilters,
} from "@/types/recipes";
import { BudgetPlannerModal } from "./BudgetPlannerModal";
import { RecipeCatalogCard } from "./RecipeCatalogCard";
import { RecipeFilterSidebar } from "./RecipeFilterSidebar";

function pickDefaultRegionId(
  regions: readonly ApiRegion[],
  queryRegionId: string,
): string {
  if (queryRegionId && regions.some((r) => r.id === queryRegionId)) {
    return queryRegionId;
  }

  const saved = loadPreferredRegion()?.toLowerCase().trim();
  if (saved) {
    const matched = regions.find((r) => r.name.toLowerCase().includes(saved));
    if (matched) return matched.id;
  }

  const surabaya = regions.find((r) =>
    r.name.toLowerCase().includes("surabaya"),
  );
  if (surabaya) return surabaya.id;

  const firstCity = regions.find((r) => r.region_level === "kabupaten_kota");
  return (firstCity ?? regions[0])?.id ?? "";
}

function toggleStringItem(list: readonly string[], id: string): string[] {
  return list.includes(id)
    ? list.filter((item) => item !== id)
    : [...list, id];
}

interface ActiveChip {
  readonly key: string;
  readonly label: string;
  readonly onRemove: () => void;
}

interface RecipeFetchState {
  readonly key: string;
  readonly recipes: RecommendedRecipe[];
  readonly sumberHarga: string;
  readonly errorMessage: string | null;
}

const OPTION_LABEL_MAP: Record<string, string> = Object.fromEntries(
  [
    ...COOKING_STYLE_OPTIONS,
    ...FLAVOR_PROFILE_OPTIONS,
    ...MAIN_INGREDIENT_OPTIONS,
    ...PLANNER_PREFERENCES,
  ].map((opt) => [opt.id, opt.label]),
);

const EMPTY_SIDEBAR: RecipeSidebarFilters = {
  cookingStyles: [],
  flavors: [],
  mainIngredients: [],
};

const EMPTY_FETCH_STATE: RecipeFetchState = {
  key: "",
  recipes: [],
  sumberHarga: "PIHPS Bank Indonesia",
  errorMessage: null,
};

export function RecipesCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const initialSearch = searchParams.get("search") ?? "";
  const queryRegionId = searchParams.get("region_id") ?? "";
  const forcePlanFromQuery = searchParams.get("plan") === "1";

  // Baca rencana budget dari session cookie tanpa hydration mismatch
  const rawSavedPlan = useSyncExternalStore(
    subscribeBudgetPlanSession,
    getBudgetPlanCookieRaw,
    getBudgetPlanServerSnapshot,
  );
  const isHydrated = rawSavedPlan !== undefined;
  const savedPlan = useMemo(
    () => parseBudgetPlanSession(rawSavedPlan),
    [rawSavedPlan],
  );

  const [regionsNonce, setRegionsNonce] = useState(0);
  const [regionsState, setRegionsState] = useState<{
    nonce: number;
    items: ApiRegion[];
    error: string | null;
  }>({ nonce: -1, items: [], error: null });
  const [isManualPlannerOpen, setIsManualPlannerOpen] =
    useState(forcePlanFromQuery);
  const [isDismissedWithoutPlan, setIsDismissedWithoutPlan] = useState(false);
  const [plannerSessionKey, setPlannerSessionKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedSort, setSelectedSort] = useState<RecipeSortId>("cheapest");
  const [sidebarFilters, setSidebarFilters] =
    useState<RecipeSidebarFilters>(EMPTY_SIDEBAR);
  const [currentPage, setCurrentPage] = useState(1);

  const [fetchState, setFetchState] =
    useState<RecipeFetchState>(EMPTY_FETCH_STATE);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [savedIdsByUser, setSavedIdsByUser] = useState<{
    userId: string;
    ids: string[];
  }>({ userId: "", ids: [] });
  const [togglingIds, setTogglingIds] = useState<string[]>([]);

  // 1. Load live wilayah PIHPS khusus Jawa Timur dari backend
  useEffect(() => {
    let isCancelled = false;

    fetchRegions({ province: DEFAULT_PIHPS_PROVINCE })
      .then((list) => {
        if (!isCancelled) {
          setRegionsState({
            nonce: regionsNonce,
            items: list,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setRegionsState({
            nonce: regionsNonce,
            items: [],
            error:
              error instanceof ApiError
                ? error.message
                : "Gagal memuat daftar wilayah PIHPS Jawa Timur.",
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [regionsNonce]);

  const isLoadingRegions = regionsState.nonce !== regionsNonce;
  const regions = regionsState.items;
  const regionsError = isLoadingRegions ? null : regionsState.error;

  const defaultRegionId = useMemo(
    () => pickDefaultRegionId(regions, queryRegionId),
    [regions, queryRegionId],
  );

  const activeRegionId = useMemo(() => {
    if (!savedPlan) return "";
    if (
      regions.length > 0 &&
      !regions.some((region) => region.id === savedPlan.regionId)
    ) {
      return defaultRegionId;
    }
    return savedPlan.regionId;
  }, [savedPlan, regions, defaultRegionId]);

  const recipeRequestKey = savedPlan
    ? `${savedPlan.budget}|${savedPlan.servings}|${activeRegionId}|${selectedSort}|${reloadNonce}`
    : "";

  // 2. Load rekomendasi resep live HANYA setelah user memilih budget
  useEffect(() => {
    if (!savedPlan || !recipeRequestKey) return;

    let isCancelled = false;

    fetchRecommendedRecipes({
      budget: savedPlan.budget,
      servings: savedPlan.servings,
      regionId: activeRegionId || undefined,
      region: activeRegionId ? undefined : "Surabaya",
      sort: selectedSort,
      limit: 200,
    })
      .then((res) => {
        if (isCancelled) return;
        setFetchState({
          key: recipeRequestKey,
          recipes: res.data,
          sumberHarga: res.sumber_harga || "PIHPS Bank Indonesia",
          errorMessage: null,
        });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setFetchState({
          key: recipeRequestKey,
          recipes: [],
          sumberHarga: "PIHPS Bank Indonesia",
          errorMessage:
            error instanceof ApiError
              ? error.message
              : "Gagal memuat rekomendasi resep dari backend.",
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [savedPlan, activeRegionId, selectedSort, recipeRequestKey]);

  // 3. Sinkronkan resep tersimpan saat user login
  useEffect(() => {
    if (!user) return;
    let isCancelled = false;

    fetchFavoriteRecipeIds().then((ids) => {
      if (!isCancelled) {
        setSavedIdsByUser({ userId: user.id, ids });
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [user]);

  const savedRecipeIds = useMemo(
    () => (user && savedIdsByUser.userId === user.id ? savedIdsByUser.ids : []),
    [user, savedIdsByUser],
  );

  // Popup otomatis terbuka jika belum ada rencana budget di session cookie
  const isPlannerOpen =
    isManualPlannerOpen ||
    (isHydrated && savedPlan === null && !isDismissedWithoutPlan);

  const plannerInitialPlan = useMemo<BudgetPlanState>(() => {
    if (savedPlan) {
      return {
        ...savedPlan,
        regionId: activeRegionId || defaultRegionId,
      };
    }
    return {
      budget: 50000,
      servings: 2,
      regionId: defaultRegionId,
      preferences: [],
    };
  }, [savedPlan, activeRegionId, defaultRegionId]);

  const activeRegionName = useMemo(() => {
    const found = regions.find((r) => r.id === activeRegionId);
    return found?.name ?? "Kota Surabaya";
  }, [regions, activeRegionId]);

  const isSettled = recipeRequestKey !== "" && fetchState.key === recipeRequestKey;
  const isLoading = savedPlan !== null && !isSettled;
  const recipes = useMemo(
    () => (isSettled ? fetchState.recipes : []),
    [isSettled, fetchState.recipes],
  );
  const errorMessage = isSettled ? fetchState.errorMessage : null;
  const sumberHarga = fetchState.sumberHarga;

  const filteredRecipes = useMemo(() => {
    if (!savedPlan) return [];

    const normalizedSearch = searchQuery.trim().toLowerCase();

    return recipes.filter((recipe) => {
      if (normalizedSearch) {
        const text =
          `${recipe.name} ${recipe.description} ${recipe.categories.join(" ")}`.toLowerCase();
        if (!text.includes(normalizedSearch)) {
          return false;
        }
      }
      return matchesRecipeFilters(recipe, savedPlan.preferences, sidebarFilters);
    });
  }, [recipes, searchQuery, savedPlan, sidebarFilters]);

  const totalItems = filteredRecipes.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RECIPES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startOffset = (safePage - 1) * RECIPES_PER_PAGE;
  const paginatedRecipes = filteredRecipes.slice(
    startOffset,
    startOffset + RECIPES_PER_PAGE,
  );
  const startIndex = totalItems === 0 ? 0 : startOffset + 1;
  const endIndex = Math.min(startOffset + RECIPES_PER_PAGE, totalItems);

  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    for (const id of sidebarFilters.cookingStyles) {
      chips.push({
        key: `style-${id}`,
        label: OPTION_LABEL_MAP[id] ?? id,
        onRemove: () => {
          setSidebarFilters((prev) => ({
            ...prev,
            cookingStyles: prev.cookingStyles.filter((item) => item !== id),
          }));
          setCurrentPage(1);
        },
      });
    }

    for (const id of sidebarFilters.flavors) {
      chips.push({
        key: `flavor-${id}`,
        label: OPTION_LABEL_MAP[id] ?? id,
        onRemove: () => {
          setSidebarFilters((prev) => ({
            ...prev,
            flavors: prev.flavors.filter((item) => item !== id),
          }));
          setCurrentPage(1);
        },
      });
    }

    for (const id of sidebarFilters.mainIngredients) {
      chips.push({
        key: `main-${id}`,
        label: OPTION_LABEL_MAP[id] ?? id,
        onRemove: () => {
          setSidebarFilters((prev) => ({
            ...prev,
            mainIngredients: prev.mainIngredients.filter((item) => item !== id),
          }));
          setCurrentPage(1);
        },
      });
    }

    if (savedPlan) {
      for (const prefId of savedPlan.preferences) {
        chips.push({
          key: `pref-${prefId}`,
          label: OPTION_LABEL_MAP[prefId] ?? prefId,
          onRemove: () => {
            saveBudgetPlanSession({
              ...savedPlan,
              preferences: savedPlan.preferences.filter(
                (item) => item !== prefId,
              ),
            });
            setCurrentPage(1);
          },
        });
      }
    }

    return chips;
  }, [sidebarFilters, savedPlan]);

  const openPlannerModal = useCallback(() => {
    setPlannerSessionKey((prev) => prev + 1);
    setIsDismissedWithoutPlan(false);
    setIsManualPlannerOpen(true);
  }, []);

  const closePlannerModal = useCallback(() => {
    setIsManualPlannerOpen(false);
    if (!savedPlan) {
      setIsDismissedWithoutPlan(true);
    }
    if (searchParams.get("plan") === "1") {
      router.replace(ROUTES.recipes, { scroll: false });
    }
  }, [savedPlan, router, searchParams]);

  const handleApplyPlan = useCallback(
    (nextPlan: BudgetPlanState) => {
      saveBudgetPlanSession(nextPlan);
      const matchedRegion = regions.find((r) => r.id === nextPlan.regionId);
      if (matchedRegion) {
        savePreferredRegion(matchedRegion.name);
      }

      setCurrentPage(1);
      setIsManualPlannerOpen(false);
      setIsDismissedWithoutPlan(false);
      if (searchParams.get("plan") === "1") {
        router.replace(ROUTES.recipes, { scroll: false });
      }
    },
    [regions, router, searchParams],
  );

  const handleResetFilters = useCallback(() => {
    setSidebarFilters(EMPTY_SIDEBAR);
    if (savedPlan && savedPlan.preferences.length > 0) {
      saveBudgetPlanSession({ ...savedPlan, preferences: [] });
    }
    setSearchQuery("");
    setCurrentPage(1);
  }, [savedPlan]);

  const handleRetry = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  const handleToggleSave = useCallback(
    async (recipeId: string) => {
      if (!user) return;
      const currentlySaved = savedRecipeIds.includes(recipeId);

      setTogglingIds((prev) =>
        prev.includes(recipeId) ? prev : [...prev, recipeId],
      );
      try {
        if (currentlySaved) {
          await removeFavoriteRecipe(recipeId);
          setSavedIdsByUser((prev) => ({
            userId: user.id,
            ids: (prev.userId === user.id ? prev.ids : []).filter(
              (id) => id !== recipeId,
            ),
          }));
        } else {
          await addFavoriteRecipe(recipeId, savedPlan?.servings ?? 2);
          setSavedIdsByUser((prev) => ({
            userId: user.id,
            ids: Array.from(
              new Set([
                ...(prev.userId === user.id ? prev.ids : []),
                recipeId,
              ]),
            ),
          }));
        }
      } catch {
        // Biarkan state sebelumnya jika permintaan gagal
      } finally {
        setTogglingIds((prev) => prev.filter((id) => id !== recipeId));
      }
    },
    [user, savedRecipeIds, savedPlan],
  );

  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container>
        {/* Header Baris Atas: Judul + Ringkasan Budget + Tombol Atur Budget */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
              Rekomendasi &amp; Jelajah Resep
            </h1>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              Temukan ide masakan lezat yang ramah di kantong dan mudah dibuat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedPlan ? (
              <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-brand-border/80 bg-brand-soft/80 px-3.5 py-2 text-xs font-semibold text-ink-primary">
                <span className="font-extrabold tabular-nums">
                  {formatRupiah(savedPlan.budget)}
                </span>
                <span aria-hidden="true" className="text-brand-border">
                  •
                </span>
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <UsersIcon className="h-3.5 w-3.5 text-brand-primary" />
                  {formatServingsRangeLabel(savedPlan.servings)}
                </span>
                <span aria-hidden="true" className="text-brand-border">
                  •
                </span>
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <MapPinIcon className="h-3.5 w-3.5 text-brand-primary" />
                  {activeRegionName}
                </span>
              </div>
            ) : null}

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openPlannerModal}
              className="rounded-xl"
            >
              {savedPlan ? "Atur Ulang Budget" : "Atur Budget"}
            </Button>
          </div>
        </header>

        {/* Layout Utama: Sidebar Filter Kiri + Konten Resep Kanan */}
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <RecipeFilterSidebar
              filters={sidebarFilters}
              onToggleCookingStyle={(id) => {
                setSidebarFilters((prev) => ({
                  ...prev,
                  cookingStyles: toggleStringItem(prev.cookingStyles, id),
                }));
                setCurrentPage(1);
              }}
              onToggleFlavor={(id) => {
                setSidebarFilters((prev) => ({
                  ...prev,
                  flavors: toggleStringItem(prev.flavors, id),
                }));
                setCurrentPage(1);
              }}
              onToggleMainIngredient={(id) => {
                setSidebarFilters((prev) => ({
                  ...prev,
                  mainIngredients: toggleStringItem(prev.mainIngredients, id),
                }));
                setCurrentPage(1);
              }}
              onReset={handleResetFilters}
            />
          </div>

          <section
            aria-label="Daftar rekomendasi resep"
            className="lg:col-span-9"
          >
            {/* Bar Pencarian + Sort */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <label htmlFor="recipes-catalog-search" className="sr-only">
                  Cari resep masakan atau bahan
                </label>
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                <input
                  id="recipes-catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari resep masakan atau bahan..."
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
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPage(1);
                    }}
                    aria-label="Hapus pencarian resep"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="relative w-full shrink-0 sm:w-auto">
                <label htmlFor="recipes-sort-select" className="sr-only">
                  Urutkan resep
                </label>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted"
                >
                  Sort by:
                </span>
                <select
                  id="recipes-sort-select"
                  value={selectedSort}
                  onChange={(event) => {
                    const nextSort = event.target.value as RecipeSortId;
                    if (nextSort !== selectedSort) {
                      setSelectedSort(nextSort);
                      setCurrentPage(1);
                    }
                  }}
                  className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-[60px] pr-9 text-xs font-semibold text-ink-primary shadow-[0_1px_2px_rgba(28,25,23,0.02)] transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 sm:w-auto sm:min-w-[196px]"
                >
                  {RECIPE_SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" />
              </div>
            </div>

            {!isHydrated ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-2xl border border-border-subtle bg-surface"
                  />
                ))}
              </div>
            ) : !savedPlan ? (
              /* State Wajib Isi Budget Terlebih Dahulu (Belum Ada di Session Cookie) */
              <div className="mt-6 rounded-2xl border border-dashed border-brand-border bg-surface px-6 py-14 text-center shadow-[0_1px_4px_rgba(28,25,23,0.03)]">
                <h2 className="text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl">
                  Atur Budget Masakmu Terlebih Dahulu
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-muted sm:text-sm">
                  Silakan tentukan budget masak, jumlah porsi, dan wilayah
                  belanjamu agar BudgetIn bisa menampilkan rekomendasi menu
                  masakan dengan perhitungan harga pasar terkini.
                </p>
                <div className="mt-6 flex justify-center">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={openPlannerModal}
                    className="rounded-xl"
                  >
                    <span>Atur Budget Sekarang</span>
                    <ArrowRightIcon />
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Strip Ringkasan & Chip Filter Aktif */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span>
                    Menampilkan{" "}
                    <strong className="font-semibold text-ink-primary">
                      {totalItems}
                    </strong>{" "}
                    menu sesuai filter
                    {activeChips.length > 0 ? ":" : ""}
                  </span>

                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-brand-border/80 bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-white"
                    >
                      <span>{chip.label}</span>
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  ))}
                </div>

                {/* Grid Kartu Resep */}
                {isLoading ? (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((idx) => (
                      <div
                        key={idx}
                        className="h-44 animate-pulse rounded-2xl border border-border-subtle bg-surface"
                      />
                    ))}
                  </div>
                ) : errorMessage ? (
                  <div className="mt-4 rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center">
                    <p className="text-sm font-bold text-red-700 dark:text-red-400">
                      Gagal memuat rekomendasi resep
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">{errorMessage}</p>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleRetry}
                      className="mt-4"
                    >
                      Coba Lagi
                    </Button>
                  </div>
                ) : paginatedRecipes.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center">
                    <p className="text-sm font-bold text-ink-primary">
                      Tidak ada resep yang cocok dengan filter ini
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Coba reset filter makanan atau naikkan nominal budget
                      masakmu.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleResetFilters}
                        className="border-border-subtle"
                      >
                        Reset Filter
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={openPlannerModal}
                      >
                        Atur Ulang Budget
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {paginatedRecipes.map((recipe) => (
                        <RecipeCatalogCard
                          key={recipe.id}
                          recipe={recipe}
                          activeBudget={savedPlan.budget}
                          regionId={activeRegionId}
                          isSaved={savedRecipeIds.includes(recipe.id)}
                          isTogglingSave={togglingIds.includes(recipe.id)}
                          onToggleSave={
                            user
                              ? (id) => {
                                  void handleToggleSave(id);
                                }
                              : undefined
                          }
                        />
                      ))}
                    </div>

                    {totalPages > 1 ? (
                      <div className="mt-5 overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                        <PricesPagination
                          currentPage={safePage}
                          totalPages={totalPages}
                          startIndex={startIndex}
                          endIndex={endIndex}
                          totalItems={totalItems}
                          itemLabel="resep"
                          ariaLabel="Navigasi halaman daftar resep"
                          onPageChange={setCurrentPage}
                        />
                      </div>
                    ) : null}

                    <p className="mt-4 text-xs text-ink-muted">
                      Menampilkan {startIndex}–{endIndex} dari {totalItems}{" "}
                      rekomendasi menu berdasarkan budget{" "}
                      <strong className="font-semibold text-ink-secondary">
                        {formatRupiah(savedPlan.budget)}
                      </strong>{" "}
                      • Wilayah {activeRegionName} • Sumber harga: {sumberHarga}
                    </p>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </Container>

      {isHydrated ? (
        <BudgetPlannerModal
          key={`${plannerSessionKey}-${savedPlan ? "saved" : "empty"}`}
          isOpen={isPlannerOpen}
          initialPlan={plannerInitialPlan}
          regions={regions}
          isLoadingRegions={isLoadingRegions}
          regionsError={regionsError}
          onRetryRegions={() => setRegionsNonce((prev) => prev + 1)}
          onClose={closePlannerModal}
          onApply={handleApplyPlan}
        />
      ) : null}
    </main>
  );
}
