package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"time"

	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	province := flag.String("province", syncs.DefaultTargetProvince, "Provinsi target sinkronisasi harga pangan")
	priceEngineURL := flag.String("price-engine-url", "", "Override URL budgetin-price-engine (default dari env PRICE_ENGINE_URL)")
	historyDays := flag.Int("days", 0, "Jumlah hari backfill riwayat dari /harga/historis (1-90; 0 = snapshot hari ini saja)")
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

	client := syncs.NewPriceEngineClient(*priceEngineURL)
	priceSync := syncs.NewPriceSync(
		client,
		ingredient.NewService(pool),
		region.NewService(pool),
		datasource.NewService(pool),
		priceobservation.NewService(pool),
	)

	var summary syncs.SyncSummary
	if *historyDays > 0 {
		fmt.Printf("Menjalankan backfill riwayat %d hari wilayah %q dari %s ...\n", *historyDays, *province, client.BaseURL())
		summary, err = priceSync.BackfillProvinceHistory(ctx, *province, *historyDays)
	} else {
		fmt.Printf("Menyinkronkan harga pangan wilayah %q dari %s ...\n", *province, client.BaseURL())
		summary, err = priceSync.SyncProvinceSnapshot(ctx, *province)
	}
	if err != nil {
		log.Fatalf("Sinkronisasi gagal: %v", err)
	}

	fmt.Printf(
		"Sinkronisasi selesai (%dms)\n  Sumber      : %s\n  Tanggal data: %s\n  Ingredients : %d\n  Regions     : %d\n  Harga       : %d\n",
		summary.DurationMs,
		summary.Source,
		summary.ObservationDate,
		summary.IngredientsUpserted,
		summary.RegionsUpserted,
		summary.PricesUpserted,
	)
}
