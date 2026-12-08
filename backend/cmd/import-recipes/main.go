package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"time"

	"budgetin/backend/internal/concepts/category"
	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	csvPath := flag.String("csv", "../dataset/Indonesian_Food_Recipes.csv", "Path ke file dataset CSV resep")
	perCategory := flag.Int("per-category", 15, "Jumlah maksimal resep yang diimpor per kategori")
	flag.Parse()

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL belum diatur")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Minute)
	defer cancel()

	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		log.Fatalf("Gagal membuat connection pool: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("Gagal ping ke Neon: %v", err)
	}

	importer := syncs.NewRecipeBudgetSync(
		recipe.NewService(pool),
		category.NewService(pool),
		ingredient.NewService(pool),
		region.NewService(pool),
		datasource.NewService(pool),
		priceobservation.NewService(pool),
	)

	fmt.Printf("Mengimpor resep dari %s (maks %d resep/kategori) ...\n", *csvPath, *perCategory)
	summary, err := importer.ImportCSV(ctx, *csvPath, *perCategory)
	if err != nil {
		log.Fatalf("Import resep gagal: %v", err)
	}

	fmt.Printf(
		"Import selesai (%dms)\n  Baseline lokal    : %d bahan\n  Resep diimpor     : %d\n  Total bahan resep : %d (matched=%d, pantry=%d, unmatched=%d)\n",
		summary.DurationMs,
		summary.LocalBaselineSeeded,
		summary.RecipesImported,
		summary.RecipeIngredientsCreated,
		summary.MatchedIngredients,
		summary.PantryStaples,
		summary.UnmatchedIngredients,
	)
}
