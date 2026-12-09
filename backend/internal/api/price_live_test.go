package api

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func TestPricesLiveDBSmoke(t *testing.T) {
	if os.Getenv("RUN_LIVE_DB_TEST") != "1" {
		t.Skip("set RUN_LIVE_DB_TEST=1 to run live Neon PostgreSQL prices test")
	}

	_ = godotenv.Load("../../.env")
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		t.Fatal("DATABASE_URL is not set in backend/.env")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		t.Fatalf("failed to connect to Neon DB: %v", err)
	}
	defer pool.Close()

	router := NewRouter(pool)

	// 1. List regions
	regRec := httptest.NewRecorder()
	router.ServeHTTP(regRec, httptest.NewRequest(http.MethodGet, "/api/v1/regions", nil))
	if regRec.Code != http.StatusOK {
		t.Fatalf("expected /regions 200, got %d: %s", regRec.Code, regRec.Body.String())
	}

	var regResp struct {
		Total int `json:"total"`
		Data  []struct {
			ID          string `json:"id"`
			Name        string `json:"name"`
			RegionLevel string `json:"region_level"`
		} `json:"data"`
	}
	if err := json.Unmarshal(regRec.Body.Bytes(), &regResp); err != nil {
		t.Fatalf("decode regions: %v", err)
	}
	t.Logf("Regions count: %d", regResp.Total)
	for i, r := range regResp.Data {
		if i < 6 {
			t.Logf("  Region[%d]: %s (%s) id=%s", i, r.Name, r.RegionLevel, r.ID)
		}
	}

	// 2. List latest prices
	priceRec := httptest.NewRecorder()
	router.ServeHTTP(priceRec, httptest.NewRequest(http.MethodGet, "/api/v1/prices/latest", nil))
	if priceRec.Code != http.StatusOK {
		t.Fatalf("expected /prices/latest 200, got %d: %s", priceRec.Code, priceRec.Body.String())
	}

	var priceResp struct {
		Sumber        string `json:"sumber"`
		TanggalUpdate string `json:"tanggal_update"`
		Total         int    `json:"total"`
		Data          []struct {
			IngredientID   string  `json:"ingredient_id"`
			IngredientName string  `json:"ingredient_name"`
			Category       string  `json:"category"`
			RegionID       string  `json:"region_id"`
			RegionName     string  `json:"region_name"`
			Price          float64 `json:"price"`
			PriceQuantity  float64 `json:"price_quantity"`
			PriceUnit      string  `json:"price_unit"`
			ObservedDate   string  `json:"observed_date"`
		} `json:"data"`
	}
	if err := json.Unmarshal(priceRec.Body.Bytes(), &priceResp); err != nil {
		t.Fatalf("decode prices: %v", err)
	}
	t.Logf("Latest prices count: %d | sumber=%s | updated=%s", priceResp.Total, priceResp.Sumber, priceResp.TanggalUpdate)
	for i, p := range priceResp.Data {
		if i < 8 {
			t.Logf("  Price[%d]: %s [%s] @ %s = Rp%.0f / %.0f %s (%s)", i, p.IngredientName, p.Category, p.RegionName, p.Price, p.PriceQuantity, p.PriceUnit, p.ObservedDate)
		}
	}

	// 3. Test history if data exists
	if len(priceResp.Data) > 0 {
		first := priceResp.Data[0]
		histURL := "/api/v1/prices/history?ingredient_id=" + first.IngredientID + "&region_id=" + first.RegionID + "&days=30"
		histRec := httptest.NewRecorder()
		router.ServeHTTP(histRec, httptest.NewRequest(http.MethodGet, histURL, nil))
		if histRec.Code != http.StatusOK {
			t.Fatalf("expected /prices/history 200, got %d: %s", histRec.Code, histRec.Body.String())
		}
		t.Logf("History sample (%s @ %s): %s", first.IngredientName, first.RegionName, histRec.Body.String())
	}

	// 4. Test categories & recipes/recommend
	catRec := httptest.NewRecorder()
	router.ServeHTTP(catRec, httptest.NewRequest(http.MethodGet, "/api/v1/categories", nil))
	if catRec.Code != http.StatusOK {
		t.Fatalf("expected /categories 200, got %d: %s", catRec.Code, catRec.Body.String())
	}
	t.Logf("Categories: %s", catRec.Body.String())

	recRec := httptest.NewRecorder()
	router.ServeHTTP(recRec, httptest.NewRequest(http.MethodGet, "/api/v1/recipes/recommend?budget=50000&servings=2&region=Surabaya&limit=10", nil))
	if recRec.Code != http.StatusOK {
		t.Fatalf("expected /recipes/recommend 200, got %d: %s", recRec.Code, recRec.Body.String())
	}
	var recResp struct {
		Total int `json:"total"`
		Data  []struct {
			ID                 string   `json:"id"`
			Name               string   `json:"name"`
			EstimatedCost      float64  `json:"estimated_cost"`
			Savings            float64  `json:"savings"`
			CookTimeMinutes    int32    `json:"cook_time_minutes"`
			Categories         []string `json:"categories"`
			MatchedIngredients int      `json:"matched_ingredients"`
			TotalIngredients   int      `json:"total_ingredients"`
		} `json:"data"`
	}
	if err := json.Unmarshal(recRec.Body.Bytes(), &recResp); err != nil {
		t.Fatalf("decode recipes: %v", err)
	}
	t.Logf("Recommended recipes (budget 50k, 2 servings): %d", recResp.Total)
	for i, r := range recResp.Data {
		t.Logf("  Recipe[%d]: %s | Rp%.0f (hemat Rp%.0f) | %dmnt | cats=%v | matched=%d/%d",
			i, r.Name, r.EstimatedCost, r.Savings, r.CookTimeMinutes, r.Categories, r.MatchedIngredients, r.TotalIngredients)
	}
}
