"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HERO_CONTENT, RECIPE_FILTER_TABS } from "@/data/landing.mock";
import { ApiError } from "@/lib/api/auth";
import { fetchLatestPrices, isLiveScrapedPrice } from "@/lib/api/prices";
import { fetchRecommendedRecipes } from "@/lib/api/recipes";
import { formatPriceUnit, resolveIngredientImage } from "@/lib/format";
import { resolveRecipeThumbnail } from "@/lib/recipe-filters";
import { buildPriceDetailPath, buildRecipeDetailPath } from "@/lib/routes";
import type { LatestPriceItem, RecommendedRecipe } from "@/lib/schemas";
import { loadPreferredRegion } from "@/lib/storage";
import type {
  FeaturedRecipe,
  IngredientMarketItem,
  RecipeInspirationItem,
} from "@/types/landing";
import { HeroSection } from "./HeroSection";
import { IngredientPricesSection } from "./IngredientPricesSection";
import { RecipeInspirationSection } from "./RecipeInspirationSection";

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

function selectRegionPriceItems(
  allItems: readonly LatestPriceItem[],
  preferredRegion: string,
): { regionName: string; items: LatestPriceItem[] } {
  const liveOnly = allItems.filter(isLiveScrapedPrice);
  const pool = liveOnly.length > 0 ? liveOnly : allItems;
  if (pool.length === 0) {
    return { regionName: preferredRegion || "Surabaya", items: [] };
  }

  const prefLower = preferredRegion.trim().toLowerCase();
  const matchedPreferred = prefLower
    ? pool.filter((item) => item.region_name.toLowerCase().includes(prefLower))
    : [];

  if (matchedPreferred.length > 0) {
    const targetRegionName = matchedPreferred[0].region_name;
    return {
      regionName: targetRegionName,
      items: matchedPreferred.filter(
        (item) => item.region_name === targetRegionName,
      ),
    };
  }

  const surabaya = pool.filter((item) =>
    item.region_name.toLowerCase().includes("surabaya"),
  );
  if (surabaya.length > 0) {
    const targetRegionName = surabaya[0].region_name;
    return {
      regionName: targetRegionName,
      items: surabaya.filter((item) => item.region_name === targetRegionName),
    };
  }

  const firstRegionName = pool[0].region_name;
  return {
    regionName: firstRegionName,
    items: pool.filter((item) => item.region_name === firstRegionName),
  };
}

function pickDiverseFeaturedRecipes(
  recipes: readonly RecommendedRecipe[],
): RecommendedRecipe[] {
  if (recipes.length <= 4) return [...recipes];

  const picked: RecommendedRecipe[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  // Pilih 4 resep dari kategori yang beragam agar carousel bervariasi
  for (const recipe of recipes) {
    if (picked.length >= 4) break;
    const primaryCat = recipe.categories[0] ?? "";
    if (primaryCat && !usedCategories.has(primaryCat)) {
      picked.push(recipe);
      usedIds.add(recipe.id);
      usedCategories.add(primaryCat);
    }
  }

  for (const recipe of recipes) {
    if (picked.length >= 4) break;
    if (!usedIds.has(recipe.id)) {
      picked.push(recipe);
      usedIds.add(recipe.id);
    }
  }

  return picked;
}

export function LandingContent() {
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isLoadingPrices, setIsLoadingPrices] = useState(true);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [pricesError, setPricesError] = useState<string | null>(null);
  const [recipesError, setRecipesError] = useState<string | null>(null);

  const [priceData, setPriceData] = useState<LatestPriceItem[]>([]);
  const [recipeData, setRecipeData] = useState<RecommendedRecipe[]>([]);
  const [activeRegionId, setActiveRegionId] = useState<string | undefined>(
    undefined,
  );
  const [preferredRegion, setPreferredRegion] = useState("Surabaya");

  useEffect(() => {
    let isCancelled = false;
    const preferred = loadPreferredRegion() ?? "Surabaya";
    const bypass = reloadNonce > 0;

    // Fetch harga bahan & resep live dari DB secara paralel (cached 3 menit)
    fetchLatestPrices({ bypassCache: bypass })
      .then((res) => {
        if (isCancelled) return;
        setPreferredRegion(preferred);
        setPriceData(res.data);
        setPricesError(null);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setPricesError(
          error instanceof ApiError
            ? error.message
            : "Gagal memuat data harga bahan dari database.",
        );
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingPrices(false);
      });

    fetchRecommendedRecipes({
      region: preferred,
      servings: 2,
      sort: "cheapest",
      limit: 40,
      bypassCache: bypass,
    })
      .then((res) => {
        if (isCancelled) return;
        setRecipeData(res.data);
        setActiveRegionId(res.region?.id);
        setRecipesError(null);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setRecipesError(
          error instanceof ApiError
            ? error.message
            : "Gagal memuat daftar resep dari database.",
        );
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingRecipes(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [reloadNonce]);

  const handleRetry = useCallback(() => {
    setIsLoadingPrices(true);
    setIsLoadingRecipes(true);
    setPricesError(null);
    setRecipesError(null);
    setReloadNonce((prev) => prev + 1);
  }, []);

  const { regionName, observedDateRaw, priceCards } = useMemo(() => {
    const selected = selectRegionPriceItems(priceData, preferredRegion);
    const staples = selectFeaturedStaples(selected.items);

    const cards: IngredientMarketItem[] = staples.map((item) => ({
      id: `${item.ingredient_id}-${item.region_id}`,
      name: item.ingredient_name,
      unitLabel: formatPriceUnit(item.price_quantity, item.price_unit),
      price: item.price,
      deltaStatus: "stable",
      deltaAmount: 0,
      imageSrc: resolveIngredientImage(item.ingredient_name),
      imageAlt: item.ingredient_name,
      href: buildPriceDetailPath(item.ingredient_id, item.region_id),
    }));

    return {
      regionName: selected.regionName,
      observedDateRaw: staples[0]?.observed_date ?? null,
      priceCards: cards,
    };
  }, [priceData, preferredRegion]);

  const featuredRecipes = useMemo<FeaturedRecipe[]>(() => {
    const picked = pickDiverseFeaturedRecipes(recipeData);
    return picked.map((recipe, index) => {
      const badge =
        index === 0
          ? "Selection of the Day"
          : recipe.categories[0] || "Budget Friendly";
      return {
        id: recipe.id,
        badge,
        title: recipe.name,
        estimatedCost: recipe.estimated_cost,
        durationMinutes: recipe.cook_time_minutes,
        servings: recipe.target_servings,
        imageSrc: resolveRecipeThumbnail(recipe),
        imageAlt: recipe.name,
        href: buildRecipeDetailPath(recipe.id, {
          servings: recipe.target_servings,
          regionId: activeRegionId,
        }),
      };
    });
  }, [recipeData, activeRegionId]);

  const inspirationRecipes = useMemo<RecipeInspirationItem[]>(
    () =>
      recipeData.map((recipe) => ({
        id: recipe.id,
        title: recipe.name,
        durationMinutes: recipe.cook_time_minutes,
        servings: recipe.target_servings,
        estimatedCost: recipe.estimated_cost,
        imageSrc: resolveRecipeThumbnail(recipe),
        imageAlt: recipe.name,
        href: buildRecipeDetailPath(recipe.id, {
          servings: recipe.target_servings,
          regionId: activeRegionId,
        }),
      })),
    [recipeData, activeRegionId],
  );

  return (
    <main className="flex-1">
      <HeroSection
        content={HERO_CONTENT}
        featuredRecipes={featuredRecipes}
        isLoading={isLoadingRecipes}
      />
      <IngredientPricesSection
        regionName={regionName}
        observedDateRaw={observedDateRaw}
        items={priceCards}
        isLoading={isLoadingPrices}
        errorMessage={pricesError}
        onRetry={handleRetry}
      />
      <RecipeInspirationSection
        tabs={RECIPE_FILTER_TABS}
        recipes={inspirationRecipes}
        isLoading={isLoadingRecipes}
        errorMessage={recipesError}
        onRetry={handleRetry}
      />
    </main>
  );
}
