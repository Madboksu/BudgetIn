import type { Page } from "@playwright/test";

export const MOCK_REGIONS = [
  {
    id: "reg-jatim",
    parent_region_id: "",
    name: "Jawa Timur",
    region_level: "provinsi",
    external_code: "",
  },
  {
    id: "reg-sby",
    parent_region_id: "reg-jatim",
    name: "Kota Surabaya",
    region_level: "kabupaten_kota",
    external_code: "",
  },
  {
    id: "reg-mlg",
    parent_region_id: "reg-jatim",
    name: "Kota Malang",
    region_level: "kabupaten_kota",
    external_code: "",
  },
];

export const MOCK_PRICES = [
  {
    ingredient_id: "ing-beras",
    ingredient_name: "Beras Kualitas Medium I",
    category: "Beras",
    external_code: "com_3",
    region_id: "reg-sby",
    region_name: "Kota Surabaya",
    region_level: "kabupaten_kota",
    price: 14500,
    price_quantity: 1,
    price_unit: "kg",
    observed_date: "2026-12-08",
    fetched_at: "2026-12-08T07:30:00Z",
    source_name: "PIHPS Bank Indonesia",
  },
  {
    ingredient_id: "ing-ayam",
    ingredient_name: "Daging Ayam Ras Segar",
    category: "Daging Ayam",
    external_code: "com_7",
    region_id: "reg-sby",
    region_name: "Kota Surabaya",
    region_level: "kabupaten_kota",
    price: 35000,
    price_quantity: 1,
    price_unit: "kg",
    observed_date: "2026-12-08",
    fetched_at: "2026-12-08T07:30:00Z",
    source_name: "PIHPS Bank Indonesia",
  },
  {
    ingredient_id: "ing-beras",
    ingredient_name: "Beras Kualitas Medium I",
    category: "Beras",
    external_code: "com_3",
    region_id: "reg-mlg",
    region_name: "Kota Malang",
    region_level: "kabupaten_kota",
    price: 14000,
    price_quantity: 1,
    price_unit: "kg",
    observed_date: "2026-12-08",
    fetched_at: "2026-12-08T07:30:00Z",
    source_name: "PIHPS Bank Indonesia",
  },
];

export const MOCK_RECIPES = [
  {
    id: "rec-soto",
    name: "Soto Ayam Lamongan",
    description: "Soto ayam kuah kuning gurih khas Jawa Timur.",
    image_url: "",
    cook_time_minutes: 25,
    base_servings: 2,
    target_servings: 2,
    categories: ["Olahan Ayam", "Masakan Rumahan"],
    estimated_cost: 28000,
    savings: 22000,
    matched_ingredients: 4,
    total_ingredients: 6,
  },
  {
    id: "rec-tahu",
    name: "Tumis Tahu Kecap Gurih",
    description: "Tumisan tahu sederhana hemat dan cepat dimasak.",
    image_url: "",
    cook_time_minutes: 15,
    base_servings: 2,
    target_servings: 2,
    categories: ["Olahan Tahu", "Masakan Rumahan"],
    estimated_cost: 15000,
    savings: 35000,
    matched_ingredients: 3,
    total_ingredients: 5,
  },
];

export interface MockApiState {
  loggedInUser: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  favorites: Map<string, { recipeId: string; savedServings: number }>;
}

export async function installMockApi(
  page: Page,
  initialUser: MockApiState["loggedInUser"] = null,
): Promise<MockApiState> {
  const state: MockApiState = {
    loggedInUser: initialUser,
    favorites: new Map(),
  };

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    // Auth endpoints
    if (path === "/api/v1/auth/me" && method === "GET") {
      if (!state.loggedInUser) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: "unauthorized" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: state.loggedInUser }),
      });
      return;
    }

    if (path === "/api/v1/auth/login" && method === "POST") {
      const body = req.postDataJSON() as { email?: string };
      state.loggedInUser = {
        id: "user-e2e-1",
        name: "Siti Tester",
        email: body.email ?? "siti@example.com",
        role: "user",
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "login berhasil",
          user: state.loggedInUser,
        }),
      });
      return;
    }

    if (path === "/api/v1/auth/logout" && method === "POST") {
      state.loggedInUser = null;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "logout berhasil" }),
      });
      return;
    }

    // Regions
    if (path === "/api/v1/regions" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          sumber: "PIHPS Bank Indonesia",
          province: "Jawa Timur",
          total: MOCK_REGIONS.length,
          data: MOCK_REGIONS,
        }),
      });
      return;
    }

    // Prices latest
    if (path === "/api/v1/prices/latest" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          sumber: "PIHPS Bank Indonesia",
          tanggal_update: "2026-12-08T07:30:00Z",
          disclaimer: "Data PIHPS Bank Indonesia",
          total: MOCK_PRICES.length,
          data: MOCK_PRICES,
        }),
      });
      return;
    }

    // Prices history
    if (path === "/api/v1/prices/history" && method === "GET") {
      const regId = url.searchParams.get("region_id") || "reg-sby";
      const region =
        MOCK_REGIONS.find((r) => r.id === regId) ?? MOCK_REGIONS[1];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          sumber: "PIHPS Bank Indonesia",
          disclaimer: "Data PIHPS Bank Indonesia",
          ingredient: {
            id: "ing-beras",
            name: "Beras Kualitas Medium I",
            category: "Beras",
            base_unit: "kg",
            external_code: "com_3",
          },
          region,
          history: [
            { date: "2026-10-15", price: 14100, quantity: 1, unit: "kg", fetched_at: "2026-10-15T07:30:00Z" },
            { date: "2026-11-15", price: 14300, quantity: 1, unit: "kg", fetched_at: "2026-11-15T07:30:00Z" },
            { date: "2026-12-05", price: 14600, quantity: 1, unit: "kg", fetched_at: "2026-12-05T07:30:00Z" },
            { date: "2026-12-08", price: 14500, quantity: 1, unit: "kg", fetched_at: "2026-12-08T07:30:00Z" },
          ],
        }),
      });
      return;
    }

    // Recipes recommend
    if (path === "/api/v1/recipes/recommend" && method === "GET") {
      const budget = Number(url.searchParams.get("budget") || 50000);
      const servings = Number(url.searchParams.get("servings") || 2);
      const scale = servings / 2;
      const data = MOCK_RECIPES.map((r) => {
        const estimated = Math.round((r.estimated_cost * scale) / 500) * 500;
        return {
          ...r,
          target_servings: servings,
          estimated_cost: estimated,
          savings: Math.max(0, budget - estimated),
        };
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          budget,
          servings,
          region: MOCK_REGIONS[1],
          sumber_harga: "PIHPS Bank Indonesia",
          total: data.length,
          data,
        }),
      });
      return;
    }

    // Recipe detail
    if (path.startsWith("/api/v1/recipes/") && method === "GET") {
      const id = decodeURIComponent(path.replace("/api/v1/recipes/", ""));
      const servings = Number(url.searchParams.get("servings") || 2);
      const base = MOCK_RECIPES.find((r) => r.id === id) ?? MOCK_RECIPES[0];
      const scale = servings / 2;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          recipe: {
            id: base.id,
            name: base.name,
            description: base.description,
            steps: "1. Siapkan semua bahan.\n2. Masak hingga matang dan sajikan.",
            meal_type: "main",
            base_servings: 2,
            cook_time_minutes: base.cook_time_minutes,
            image_url: "",
          },
          target_servings: servings,
          region: MOCK_REGIONS[1],
          categories: base.categories,
          estimated_cost: Math.round((base.estimated_cost * scale) / 500) * 500,
          ingredients: [
            {
              raw_name: "Daging ayam segar",
              scaled_quantity: 250 * scale,
              unit: "gram",
              match_status: "matched",
              ingredient_id: "ing-ayam",
              estimated_price: Math.round(17500 * scale),
            },
          ],
          sumber_harga: "PIHPS Bank Indonesia",
        }),
      });
      return;
    }

    // Favorites
    if (path === "/api/v1/favorites" && method === "GET") {
      if (!state.loggedInUser) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: "unauthorized" }),
        });
        return;
      }
      const list = Array.from(state.favorites.values()).map((fav) => {
        const rec =
          MOCK_RECIPES.find((r) => r.id === fav.recipeId) ?? MOCK_RECIPES[0];
        const scale = fav.savedServings / 2;
        return {
          recipe_id: rec.id,
          name: rec.name,
          description: rec.description,
          image_url: "",
          cook_time_minutes: rec.cook_time_minutes,
          base_servings: 2,
          saved_servings: fav.savedServings,
          target_servings: fav.savedServings,
          categories: rec.categories,
          estimated_cost: Math.round((rec.estimated_cost * scale) / 500) * 500,
          matched_ingredients: rec.matched_ingredients,
          total_ingredients: rec.total_ingredients,
          favorited_at: "2026-12-09T08:00:00Z",
        };
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ total: list.length, data: list }),
      });
      return;
    }

    if (path.startsWith("/api/v1/favorites/")) {
      if (!state.loggedInUser) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: "unauthorized" }),
        });
        return;
      }
      const recipeId = decodeURIComponent(
        path.replace("/api/v1/favorites/", ""),
      );
      if (method === "POST") {
        const body = (req.postDataJSON() as { servings?: number } | null) ?? {};
        const savedServings = body.servings ?? 2;
        state.favorites.set(recipeId, { recipeId, savedServings });
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            user_id: state.loggedInUser.id,
            recipe_id: recipeId,
            saved_servings: savedServings,
            created_at: "2026-12-09T08:00:00Z",
          }),
        });
        return;
      }
      if (method === "PATCH") {
        const body = (req.postDataJSON() as { servings?: number } | null) ?? {};
        const nextServings = body.servings ?? 2;
        state.favorites.set(recipeId, { recipeId, savedServings: nextServings });
        const rec =
          MOCK_RECIPES.find((r) => r.id === recipeId) ?? MOCK_RECIPES[0];
        const scale = nextServings / 2;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            recipe_id: rec.id,
            name: rec.name,
            description: rec.description,
            image_url: "",
            cook_time_minutes: rec.cook_time_minutes,
            base_servings: 2,
            saved_servings: nextServings,
            target_servings: nextServings,
            categories: rec.categories,
            estimated_cost: Math.round((rec.estimated_cost * scale) / 500) * 500,
            matched_ingredients: rec.matched_ingredients,
            total_ingredients: rec.total_ingredients,
            favorited_at: "2026-12-09T08:00:00Z",
          }),
        });
        return;
      }
      if (method === "DELETE") {
        state.favorites.delete(recipeId);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ message: "resep dihapus dari favorit" }),
        });
        return;
      }
    }

    await route.continue();
  });

  return state;
}
