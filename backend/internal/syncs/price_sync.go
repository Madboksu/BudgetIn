package syncs

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/region"
)

const (
	DefaultSourceName = "PIHPS Bank Indonesia"
	DefaultDisclaimer = "Data harga pangan bersumber dari PIHPS Bank Indonesia (Pasar Tradisional) melalui agregator tidak resmi budgetin-price-engine."
)

type PriceSync struct {
	client      *PriceEngineClient
	ingredients *ingredient.Service
	regions     *region.Service
	sources     *datasource.Service
	prices      *priceobservation.Service
}

func NewPriceSync(
	client *PriceEngineClient,
	ingredients *ingredient.Service,
	regions *region.Service,
	sources *datasource.Service,
	prices *priceobservation.Service,
) *PriceSync {
	return &PriceSync{
		client:      client,
		ingredients: ingredients,
		regions:     regions,
		sources:     sources,
		prices:      prices,
	}
}

type SyncSummary struct {
	Province            string `json:"province"`
	Source              string `json:"source"`
	ObservationDate     string `json:"observation_date"`
	IngredientsUpserted int    `json:"ingredients_upserted"`
	RegionsUpserted     int    `json:"regions_upserted"`
	PricesUpserted      int    `json:"prices_upserted"`
	DurationMs          int64  `json:"duration_ms"`
}

// SyncProvinceSnapshot menyinkronkan komoditas, wilayah, dan snapshot harga terbaru
// untuk satu provinsi (default: Jawa Timur) dari budgetin-price-engine ke database Neon.
func (s *PriceSync) SyncProvinceSnapshot(ctx context.Context, province string) (SyncSummary, error) {
	started := time.Now()
	if strings.TrimSpace(province) == "" {
		province = DefaultTargetProvince
	}

	komResp, err := s.client.GetKomoditas(ctx)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("fetch komoditas: %w", err)
	}

	wilResp, err := s.client.GetWilayahByProvinsi(ctx, province)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("fetch wilayah %q: %w", province, err)
	}

	snapResp, err := s.client.GetLatestPricesByProvinsi(ctx, province)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("fetch harga terbaru %q: %w", province, err)
	}

	sourceName := strings.TrimSpace(snapResp.Sumber)
	if sourceName == "" {
		sourceName = DefaultSourceName
	}
	description := strings.TrimSpace(snapResp.Disclaimer)
	if description == "" {
		description = DefaultDisclaimer
	}

	src, err := s.sources.Upsert(ctx, datasource.UpsertInput{
		Name:        sourceName,
		SourceType:  "price_engine_api",
		Description: description,
		SourceURL:   s.client.BaseURL(),
	})
	if err != nil {
		return SyncSummary{}, fmt.Errorf("upsert data_source: %w", err)
	}

	// 1. Upsert komoditas -> ingredients
	ingByCode := make(map[string]ingredient.Ingredient, len(komResp.Data))
	for _, k := range komResp.Data {
		category := ""
		if k.Kategori != nil {
			category = *k.Kategori
		}
		ing, err := s.ingredients.UpsertByExternalCode(ctx, ingredient.CreateInput{
			Name:         k.Nama,
			Category:     category,
			BaseUnit:     k.Satuan,
			ExternalCode: k.ID,
		})
		if err != nil {
			return SyncSummary{}, fmt.Errorf("upsert ingredient %s (%s): %w", k.ID, k.Nama, err)
		}
		ingByCode[k.ID] = ing
	}

	// 2. Upsert wilayah: provinsi dulu agar parent_region_id tersedia untuk kabupaten/kota
	regByKey := make(map[string]region.Region, len(wilResp.Data))
	provIDByName := make(map[string]string)

	for _, w := range wilResp.Data {
		if w.Level != "provinsi" {
			continue
		}
		reg, err := s.regions.Upsert(ctx, region.UpsertInput{
			Name:        w.Nama,
			RegionLevel: w.Level,
		})
		if err != nil {
			return SyncSummary{}, fmt.Errorf("upsert region provinsi %s: %w", w.Nama, err)
		}
		regByKey[regionKey(w.Level, w.Nama)] = reg
		provIDByName[strings.ToLower(strings.TrimSpace(w.Nama))] = reg.ID
	}

	for _, w := range wilResp.Data {
		if w.Level == "provinsi" {
			continue
		}
		parentID := ""
		if w.Provinsi != nil {
			parentID = provIDByName[strings.ToLower(strings.TrimSpace(*w.Provinsi))]
		}
		reg, err := s.regions.Upsert(ctx, region.UpsertInput{
			ParentRegionID: parentID,
			Name:           w.Nama,
			RegionLevel:    w.Level,
		})
		if err != nil {
			return SyncSummary{}, fmt.Errorf("upsert region %s %s: %w", w.Level, w.Nama, err)
		}
		regByKey[regionKey(w.Level, w.Nama)] = reg
	}

	// 3. Upsert snapshot harga terbaru -> price_observations
	obsDateStr := ""
	pricesUpserted := 0
	if snapResp.Tanggal != nil && strings.TrimSpace(*snapResp.Tanggal) != "" {
		obsDateStr = strings.TrimSpace(*snapResp.Tanggal)
		obsTime, err := time.Parse("2006-01-02", obsDateStr)
		if err != nil {
			return SyncSummary{}, fmt.Errorf("parse tanggal snapshot %q: %w", obsDateStr, err)
		}

		for _, item := range snapResp.Data {
			ing, ok := ingByCode[item.Komoditas.ID]
			if !ok {
				ing, err = s.ingredients.UpsertByExternalCode(ctx, ingredient.CreateInput{
					Name:         item.Komoditas.Nama,
					BaseUnit:     item.Komoditas.Satuan,
					ExternalCode: item.Komoditas.ID,
				})
				if err != nil {
					return SyncSummary{}, fmt.Errorf("upsert fallback ingredient %s: %w", item.Komoditas.ID, err)
				}
				ingByCode[item.Komoditas.ID] = ing
			}

			unit := strings.TrimSpace(item.Komoditas.Satuan)
			if unit == "" {
				unit = "kg"
			}

			for _, ph := range item.Harga {
				key := regionKey(ph.Wilayah.Level, ph.Wilayah.Nama)
				reg, ok := regByKey[key]
				if !ok {
					parentID := ""
					if ph.Wilayah.Provinsi != nil {
						parentID = provIDByName[strings.ToLower(strings.TrimSpace(*ph.Wilayah.Provinsi))]
					}
					reg, err = s.regions.Upsert(ctx, region.UpsertInput{
						ParentRegionID: parentID,
						Name:           ph.Wilayah.Nama,
						RegionLevel:    ph.Wilayah.Level,
					})
					if err != nil {
						return SyncSummary{}, fmt.Errorf("upsert fallback region %s: %w", ph.Wilayah.Nama, err)
					}
					regByKey[key] = reg
				}

				extRecordID := fmt.Sprintf("%s|%s|%s|%s", item.Komoditas.ID, ph.Wilayah.Level, ph.Wilayah.Nama, obsDateStr)
				_, err = s.prices.Upsert(ctx, priceobservation.UpsertInput{
					IngredientID:     ing.ID,
					RegionID:         reg.ID,
					SourceID:         src.ID,
					ExternalRecordID: extRecordID,
					Price:            float64(ph.Harga),
					PriceQuantity:    1,
					PriceUnit:        unit,
					ObservedAt:       obsTime,
				})
				if err != nil {
					return SyncSummary{}, fmt.Errorf("upsert price %s @ %s: %w", item.Komoditas.ID, ph.Wilayah.Nama, err)
				}
				pricesUpserted++
			}
		}
	}

	return SyncSummary{
		Province:            province,
		Source:              src.Name,
		ObservationDate:     obsDateStr,
		IngredientsUpserted: len(ingByCode),
		RegionsUpserted:     len(regByKey),
		PricesUpserted:      pricesUpserted,
		DurationMs:          time.Since(started).Milliseconds(),
	}, nil
}

type LatestPriceFilter struct {
	RegionID     string
	RegionSearch string
	IngredientID string
	Search       string
	Category     string
}

type LatestPriceItem struct {
	IngredientID   string    `json:"ingredient_id"`
	IngredientName string    `json:"ingredient_name"`
	Category       string    `json:"category,omitempty"`
	ExternalCode   string    `json:"external_code,omitempty"`
	RegionID       string    `json:"region_id"`
	RegionName     string    `json:"region_name"`
	RegionLevel    string    `json:"region_level"`
	Price          float64   `json:"price"`
	PriceQuantity  float64   `json:"price_quantity"`
	PriceUnit      string    `json:"price_unit"`
	ObservedDate   string    `json:"observed_date"`
	FetchedAt      time.Time `json:"fetched_at"`
	SourceName     string    `json:"source_name"`
}

type LatestPricesResponse struct {
	Sumber        string            `json:"sumber"`
	TanggalUpdate *time.Time        `json:"tanggal_update,omitempty"`
	Disclaimer    string            `json:"disclaimer"`
	Total         int               `json:"total"`
	Data          []LatestPriceItem `json:"data"`
}

// ListLatestPrices menggabungkan observasi harga terbaru dengan metadata bahan, wilayah, dan sumber.
func (s *PriceSync) ListLatestPrices(ctx context.Context, filter LatestPriceFilter) (LatestPricesResponse, error) {
	obsList, err := s.prices.ListLatest(ctx, filter.RegionID, filter.IngredientID)
	if err != nil {
		return LatestPricesResponse{}, err
	}

	ingList, err := s.ingredients.List(ctx, filter.Search, filter.Category)
	if err != nil {
		return LatestPricesResponse{}, err
	}
	ingMap := make(map[string]ingredient.Ingredient, len(ingList))
	for _, ing := range ingList {
		ingMap[ing.ID] = ing
	}

	regList, err := s.regions.List(ctx, "", filter.RegionSearch)
	if err != nil {
		return LatestPricesResponse{}, err
	}
	regMap := make(map[string]region.Region, len(regList))
	for _, reg := range regList {
		regMap[reg.ID] = reg
	}

	srcList, err := s.sources.List(ctx)
	if err != nil {
		return LatestPricesResponse{}, err
	}
	srcMap := make(map[string]datasource.DataSource, len(srcList))
	for _, src := range srcList {
		srcMap[src.ID] = src
	}

	items := make([]LatestPriceItem, 0, len(obsList))
	var latestFetched *time.Time
	sourceName := DefaultSourceName

	for _, obs := range obsList {
		ing, ok := ingMap[obs.IngredientID]
		if !ok {
			continue
		}
		reg, ok := regMap[obs.RegionID]
		if !ok {
			continue
		}
		src := srcMap[obs.SourceID]
		if src.Name != "" {
			sourceName = src.Name
		}
		if latestFetched == nil || obs.FetchedAt.After(*latestFetched) {
			t := obs.FetchedAt
			latestFetched = &t
		}

		items = append(items, LatestPriceItem{
			IngredientID:   ing.ID,
			IngredientName: ing.Name,
			Category:       ing.Category,
			ExternalCode:   ing.ExternalCode,
			RegionID:       reg.ID,
			RegionName:     reg.Name,
			RegionLevel:    reg.RegionLevel,
			Price:          obs.Price,
			PriceQuantity:  obs.PriceQuantity,
			PriceUnit:      obs.PriceUnit,
			ObservedDate:   obs.ObservedAt.Format("2006-01-02"),
			FetchedAt:      obs.FetchedAt,
			SourceName:     src.Name,
		})
	}

	sort.Slice(items, func(i, j int) bool {
		if items[i].IngredientName != items[j].IngredientName {
			return items[i].IngredientName < items[j].IngredientName
		}
		return items[i].RegionName < items[j].RegionName
	})

	return LatestPricesResponse{
		Sumber:        sourceName,
		TanggalUpdate: latestFetched,
		Disclaimer:    DefaultDisclaimer,
		Total:         len(items),
		Data:          items,
	}, nil
}

type PriceHistoryPoint struct {
	Date      string    `json:"date"`
	Price     float64   `json:"price"`
	Quantity  float64   `json:"quantity"`
	Unit      string    `json:"unit"`
	FetchedAt time.Time `json:"fetched_at"`
}

type PriceHistoryResponse struct {
	Sumber     string                `json:"sumber"`
	Disclaimer string                `json:"disclaimer"`
	Ingredient ingredient.Ingredient `json:"ingredient"`
	Region     region.Region         `json:"region"`
	History    []PriceHistoryPoint   `json:"history"`
}

func (s *PriceSync) GetPriceHistory(ctx context.Context, ingredientID, regionID string, days int) (PriceHistoryResponse, error) {
	if days <= 0 {
		days = 30
	}
	if days > 90 {
		days = 90
	}

	ing, err := s.ingredients.GetByID(ctx, ingredientID)
	if err != nil {
		return PriceHistoryResponse{}, err
	}
	reg, err := s.regions.GetByID(ctx, regionID)
	if err != nil {
		return PriceHistoryResponse{}, err
	}

	since := time.Now().UTC().AddDate(0, 0, -days)
	obsList, err := s.prices.ListHistory(ctx, ingredientID, regionID, since)
	if err != nil {
		return PriceHistoryResponse{}, err
	}

	points := make([]PriceHistoryPoint, 0, len(obsList))
	for _, o := range obsList {
		points = append(points, PriceHistoryPoint{
			Date:      o.ObservedAt.Format("2006-01-02"),
			Price:     o.Price,
			Quantity:  o.PriceQuantity,
			Unit:      o.PriceUnit,
			FetchedAt: o.FetchedAt,
		})
	}

	return PriceHistoryResponse{
		Sumber:     DefaultSourceName,
		Disclaimer: DefaultDisclaimer,
		Ingredient: ing,
		Region:     reg,
		History:    points,
	}, nil
}

func regionKey(level, name string) string {
	return strings.ToLower(strings.TrimSpace(level)) + "|" + strings.ToLower(strings.TrimSpace(name))
}
