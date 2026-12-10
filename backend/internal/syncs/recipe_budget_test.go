package syncs

import (
	"errors"
	"testing"

	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
)

func TestEstimateRecipeCost_ScalesWithServings(t *testing.T) {
	items := []recipe.RecipeIngredient{
		{
			IngredientID:      "ing-ayam",
			RawIngredientName: "500 gram daging ayam",
			Quantity:          500,
			Unit:              "gram",
			MatchStatus:       "matched",
		},
		{
			IngredientID:      "ing-bawang",
			RawIngredientName: "100 gram bawang merah",
			Quantity:          100,
			Unit:              "gram",
			MatchStatus:       "matched",
		},
		{
			RawIngredientName: "garam secukupnya",
			Quantity:          1,
			Unit:              "sdt",
			MatchStatus:       "pantry_staple",
		},
	}

	priceMap := map[string]float64{
		"ing-ayam":   36000, // Rp 36.000 / kg -> 0.5 kg = Rp 18.000
		"ing-bawang": 32000, // Rp 32.000 / kg -> 0.1 kg = Rp 3.200
	}

	cost2, matched2 := estimateRecipeCost(2, 2, items, priceMap)
	if matched2 != 2 {
		t.Fatalf("expected 2 matched ingredients, got %d", matched2)
	}
	// 18.000 + 3.200 = 21.200 -> dibulatkan ke kelipatan 500 terdekat = 21.000
	if cost2 != 21000 {
		t.Fatalf("expected cost 21000 for 2 servings, got %.0f", cost2)
	}

	cost4, matched4 := estimateRecipeCost(2, 4, items, priceMap)
	if matched4 != 2 {
		t.Fatalf("expected 2 matched ingredients for 4 servings, got %d", matched4)
	}
	// 2x lipat -> 42.400 -> dibulatkan ke 42.500
	if cost4 != 42500 {
		t.Fatalf("expected cost 42500 for 4 servings, got %.0f", cost4)
	}
}

func TestResolveRegionsFromSlice_AndPriceFallback(t *testing.T) {
	regions := []region.Region{
		{ID: "prov-jatim", Name: "Jawa Timur", RegionLevel: "provinsi"},
		{ID: "city-sby", ParentRegionID: "prov-jatim", Name: "Kota Surabaya", RegionLevel: "kabupaten_kota"},
		{ID: "city-mlg", ParentRegionID: "prov-jatim", Name: "Kota Malang", RegionLevel: "kabupaten_kota"},
	}

	target, fallback, err := resolveRegionsFromSlice(regions, "city-sby", "")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if target == nil || target.ID != "city-sby" {
		t.Fatalf("expected target city-sby, got %+v", target)
	}
	if fallback == nil || fallback.ID != "prov-jatim" {
		t.Fatalf("expected fallback prov-jatim, got %+v", fallback)
	}

	// ID tidak ditemukan -> ErrNotFound
	_, _, err = resolveRegionsFromSlice(regions, "unknown-id", "")
	if !errors.Is(err, region.ErrNotFound) {
		t.Fatalf("expected region.ErrNotFound, got %v", err)
	}

	// Harga kota menimpa harga rata-rata provinsi, komoditas lain fallback ke provinsi
	cat := &cachedRecipeCatalog{
		pricesByRegion: map[string]map[string]float64{
			"prov-jatim": {"ing-beras": 13500, "ing-telur": 28000},
			"city-sby":   {"ing-beras": 14500},
		},
	}
	priceMap := buildPriceMapFromCatalog(cat, target, fallback)
	if priceMap["ing-beras"] != 14500 {
		t.Fatalf("expected city price 14500 for beras, got %.0f", priceMap["ing-beras"])
	}
	if priceMap["ing-telur"] != 28000 {
		t.Fatalf("expected province fallback price 28000 for telur, got %.0f", priceMap["ing-telur"])
	}
}
