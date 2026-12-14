package syncs

import (
	"context"
	"fmt"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/region"
)

// SyncSiskaperbapoJatim mengambil data harga komoditas pangan Jawa Timur (7 hari terakhir)
// dari SISKAPERBAPO Jatim dan menyimpannya ke database bersama data PIHPS.
func (s *PriceSync) SyncSiskaperbapoJatim(ctx context.Context, client *SiskaperbapoClient) (SyncSummary, error) {
	started := time.Now()
	if client == nil {
		client = NewSiskaperbapoClient("")
	}

	commodities, err := client.FetchAllDefault(ctx)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("fetch siskaperbapo jatim: %w", err)
	}

	src, err := s.sources.Upsert(ctx, datasource.UpsertInput{
		Name:        DefaultSiskaperbapoSourceName,
		SourceType:  "html_scraper",
		Description: DefaultSiskaperbapoDisclaimer,
		SourceURL:   client.Endpoint(),
	})
	if err != nil {
		return SyncSummary{}, fmt.Errorf("upsert data_source siskaperbapo: %w", err)
	}

	// Pastikan region provinsi Jawa Timur tersedia sebagai parent_region_id.
	provReg, err := s.regions.Upsert(ctx, region.UpsertInput{
		Name:        DefaultTargetProvince,
		RegionLevel: "provinsi",
	})
	if err != nil {
		return SyncSummary{}, fmt.Errorf("upsert region provinsi %s: %w", DefaultTargetProvince, err)
	}

	existingRegions, err := s.ListRegions(ctx, "", "", DefaultTargetProvince)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("list existing regions jatim: %w", err)
	}

	regLookup := make(map[string]region.Region, len(existingRegions)+40)
	regLookup[normalizeJatimRegionKey("provinsi", DefaultTargetProvince)] = provReg
	for _, r := range existingRegions {
		regLookup[normalizeJatimRegionKey(r.RegionLevel, r.Name)] = r
	}

	ingUpserted := make(map[string]ingredient.Ingredient, len(commodities))
	regUpserted := make(map[string]struct{})
	var obsInputs []priceobservation.UpsertInput
	latestDate := ""

	for _, item := range commodities {
		extCode := "siskaperbapo:" + item.Commodity.ID
		ing, err := s.ingredients.UpsertByExternalCode(ctx, ingredient.CreateInput{
			Name:         item.Commodity.Name,
			Category:     item.Commodity.Category,
			BaseUnit:     NormalizeUnit(item.Commodity.Unit, ""),
			ExternalCode: extCode,
		})
		if err != nil {
			return SyncSummary{}, fmt.Errorf("upsert ingredient %s (%s): %w", extCode, item.Commodity.Name, err)
		}
		ingUpserted[extCode] = ing

		for _, rp := range item.Regions {
			key := normalizeJatimRegionKey(rp.RegionLevel, rp.RegionName)
			reg, ok := regLookup[key]
			if !ok {
				canonicalName := canonicalJatimRegionName(rp.RegionLevel, rp.RegionName)
				parentID := ""
				if rp.RegionLevel != "provinsi" {
					parentID = provReg.ID
				}
				reg, err = s.regions.Upsert(ctx, region.UpsertInput{
					ParentRegionID: parentID,
					Name:           canonicalName,
					RegionLevel:    rp.RegionLevel,
				})
				if err != nil {
					return SyncSummary{}, fmt.Errorf("upsert region %s (%s): %w", canonicalName, rp.RegionLevel, err)
				}
				regLookup[key] = reg
			}
			regUpserted[reg.ID] = struct{}{}

			for dateStr, price := range rp.Prices {
				if price <= 0 {
					continue
				}
				obsTime, err := time.Parse("2006-01-02", dateStr)
				if err != nil {
					continue
				}
				if dateStr > latestDate {
					latestDate = dateStr
				}

				obsInputs = append(obsInputs, priceobservation.UpsertInput{
					IngredientID:     ing.ID,
					RegionID:         reg.ID,
					SourceID:         src.ID,
					ExternalRecordID: fmt.Sprintf("%s|%s|%s|%s", extCode, reg.RegionLevel, reg.Name, dateStr),
					Price:            float64(price),
					PriceQuantity:    1,
					PriceUnit:        NormalizeUnit(item.Commodity.Unit, ""),
					ObservedAt:       obsTime,
				})
			}
		}
	}

	pricesUpserted := 0
	if len(obsInputs) > 0 {
		pricesUpserted, err = s.prices.BulkUpsert(ctx, obsInputs)
		if err != nil {
			return SyncSummary{}, fmt.Errorf("bulk upsert siskaperbapo prices: %w", err)
		}
	}

	s.invalidateCache()

	return SyncSummary{
		Province:            DefaultTargetProvince,
		Source:              src.Name,
		ObservationDate:     latestDate,
		IngredientsUpserted: len(ingUpserted),
		RegionsUpserted:     len(regUpserted),
		PricesUpserted:      pricesUpserted,
		DurationMs:          time.Since(started).Milliseconds(),
	}, nil
}

func normalizeJatimRegionKey(level, name string) string {
	lvl := strings.ToLower(strings.TrimSpace(level))
	n := strings.ToLower(strings.TrimSpace(name))
	if lvl == "provinsi" {
		n = strings.TrimPrefix(n, "propinsi ")
		n = strings.TrimPrefix(n, "provinsi ")
		return "provinsi:" + strings.TrimSpace(n)
	}
	if strings.HasPrefix(n, "kabupaten ") {
		return "kab:" + strings.TrimSpace(strings.TrimPrefix(n, "kabupaten "))
	}
	if strings.HasPrefix(n, "kab. ") {
		return "kab:" + strings.TrimSpace(strings.TrimPrefix(n, "kab. "))
	}
	if strings.HasPrefix(n, "kota ") {
		return "kota:" + strings.TrimSpace(strings.TrimPrefix(n, "kota "))
	}
	return lvl + ":" + n
}

func canonicalJatimRegionName(level, name string) string {
	trimmed := strings.TrimSpace(name)
	if level == "provinsi" {
		return DefaultTargetProvince
	}
	lower := strings.ToLower(trimmed)
	if strings.HasPrefix(lower, "kabupaten ") {
		return "Kab. " + strings.TrimSpace(trimmed[len("kabupaten "):])
	}
	return trimmed
}
