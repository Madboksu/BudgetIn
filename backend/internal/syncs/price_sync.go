package syncs

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"

	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/region"

	"golang.org/x/sync/errgroup"
)

const (
	DefaultSourceName = "PIHPS Bank Indonesia"
	DefaultDisclaimer = "Data harga pangan bersumber dari PIHPS Bank Indonesia (Pasar Tradisional) melalui agregator tidak resmi budgetin-price-engine."
	defaultCacheTTL   = 10 * time.Minute
)

type cachedLatestSnapshot struct {
	response  LatestPricesResponse
	expiresAt time.Time
}

type cachedRegions struct {
	items     []region.Region
	expiresAt time.Time
}

type cachedHistory struct {
	response  PriceHistoryResponse
	expiresAt time.Time
}

type PriceSync struct {
	client      *PriceEngineClient
	ingredients *ingredient.Service
	regions     *region.Service
	sources     *datasource.Service
	prices      *priceobservation.Service

	cacheMu      sync.RWMutex
	loadMu       sync.Mutex
	latestCache  *cachedLatestSnapshot
	regionCache  *cachedRegions
	historyCache map[string]*cachedHistory
}

func NewPriceSync(
	client *PriceEngineClient,
	ingredients *ingredient.Service,
	regions *region.Service,
	sources *datasource.Service,
	prices *priceobservation.Service,
) *PriceSync {
	return &PriceSync{
		client:       client,
		ingredients:  ingredients,
		regions:      regions,
		sources:      sources,
		prices:       prices,
		historyCache: make(map[string]*cachedHistory),
	}
}

func (s *PriceSync) invalidateCache() {
	s.cacheMu.Lock()
	s.latestCache = nil
	s.regionCache = nil
	s.historyCache = make(map[string]*cachedHistory)
	s.cacheMu.Unlock()
}

// WarmCache memanaskan cache wilayah & harga terbaru di latar belakang saat server mulai berjalan.
func (s *PriceSync) WarmCache(ctx context.Context) {
	_, _ = s.loadAllLatestSnapshot(ctx)
}

// ListRegions mengambil daftar wilayah dengan in-memory cache TTL 10 menit.
// Jika province diisi (default: "Jawa Timur"), hasil dibatasi ketat hanya untuk
// provinsi tersebut beserta kabupaten/kota turunannya dari hasil scraping PIHPS.
func (s *PriceSync) ListRegions(ctx context.Context, level, search, province string) ([]region.Region, error) {
	now := time.Now()

	s.cacheMu.RLock()
	cached := s.regionCache
	s.cacheMu.RUnlock()

	var allRegions []region.Region
	if cached != nil && now.Before(cached.expiresAt) {
		allRegions = cached.items
	} else {
		fetched, err := s.regions.List(ctx, "", "")
		if err != nil {
			return nil, err
		}
		s.cacheMu.Lock()
		s.regionCache = &cachedRegions{
			items:     fetched,
			expiresAt: time.Now().Add(defaultCacheTTL),
		}
		s.cacheMu.Unlock()
		allRegions = fetched
	}

	scoped := filterRegionsByProvince(allRegions, province)

	levelFilter := strings.ToLower(strings.TrimSpace(level))
	searchFilter := strings.ToLower(strings.TrimSpace(search))

	out := make([]region.Region, 0, len(scoped))
	for _, r := range scoped {
		if levelFilter != "" && strings.ToLower(r.RegionLevel) != levelFilter {
			continue
		}
		if searchFilter != "" && !strings.Contains(strings.ToLower(r.Name), searchFilter) {
			continue
		}
		out = append(out, r)
	}
	return out, nil
}

func filterRegionsByProvince(allRegions []region.Region, province string) []region.Region {
	provFilter := strings.TrimSpace(province)
	if provFilter == "" || strings.EqualFold(provFilter, "all") {
		return allRegions
	}

	var provID string
	for _, r := range allRegions {
		if strings.EqualFold(r.RegionLevel, "provinsi") && strings.EqualFold(strings.TrimSpace(r.Name), provFilter) {
			provID = r.ID
			break
		}
	}
	if provID == "" {
		return []region.Region{}
	}

	out := make([]region.Region, 0, len(allRegions))
	for _, r := range allRegions {
		if r.ID == provID || r.ParentRegionID == provID {
			out = append(out, r)
		}
	}
	return out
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
			BaseUnit:     NormalizeUnit(k.Satuan, ""),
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

	// 3. Upsert snapshot harga terbaru -> price_observations secara bulk
	obsDateStr := ""
	pricesUpserted := 0
	if snapResp.Tanggal != nil && strings.TrimSpace(*snapResp.Tanggal) != "" {
		obsDateStr = strings.TrimSpace(*snapResp.Tanggal)
		obsTime, err := time.Parse("2006-01-02", obsDateStr)
		if err != nil {
			return SyncSummary{}, fmt.Errorf("parse tanggal snapshot %q: %w", obsDateStr, err)
		}

		var snapshotInputs []priceobservation.UpsertInput
		for _, item := range snapResp.Data {
			ing, ok := ingByCode[item.Komoditas.ID]
			if !ok {
				ing, err = s.ingredients.UpsertByExternalCode(ctx, ingredient.CreateInput{
					Name:         item.Komoditas.Nama,
					BaseUnit:     NormalizeUnit(item.Komoditas.Satuan, ""),
					ExternalCode: item.Komoditas.ID,
				})
				if err != nil {
					return SyncSummary{}, fmt.Errorf("upsert fallback ingredient %s: %w", item.Komoditas.ID, err)
				}
				ingByCode[item.Komoditas.ID] = ing
			}

			unit := NormalizeUnit(item.Komoditas.Satuan, "")
			if unit == "secukupnya" {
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
				snapshotInputs = append(snapshotInputs, priceobservation.UpsertInput{
					IngredientID:     ing.ID,
					RegionID:         reg.ID,
					SourceID:         src.ID,
					ExternalRecordID: extRecordID,
					Price:            float64(ph.Harga),
					PriceQuantity:    1,
					PriceUnit:        unit,
					ObservedAt:       obsTime,
				})
			}
		}

		pricesUpserted, err = s.prices.BulkUpsert(ctx, snapshotInputs)
		if err != nil {
			return SyncSummary{}, fmt.Errorf("bulk upsert snapshot prices: %w", err)
		}
	}

	s.invalidateCache()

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

// BackfillProvinceHistory mengambil riwayat harga hingga 90 hari terakhir untuk seluruh komoditas
// di satu provinsi dari /harga/historis pada budgetin-price-engine lalu menyimpannya secara batch ke Neon.
func (s *PriceSync) BackfillProvinceHistory(ctx context.Context, province string, days int) (SyncSummary, error) {
	started := time.Now()
	if strings.TrimSpace(province) == "" {
		province = DefaultTargetProvince
	}
	if days <= 0 {
		days = 90
	}
	if days > 90 {
		days = 90
	}

	// Pastikan master komoditas, wilayah, dan data_source sudah sinkron dulu
	baseSummary, err := s.SyncProvinceSnapshot(ctx, province)
	if err != nil {
		return SyncSummary{}, err
	}

	srcList, err := s.sources.List(ctx)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("list sources: %w", err)
	}
	var srcID string
	for _, src := range srcList {
		if src.SourceType == "price_engine_api" || strings.EqualFold(src.Name, baseSummary.Source) {
			srcID = src.ID
			break
		}
	}
	if srcID == "" {
		return SyncSummary{}, fmt.Errorf("data source %q tidak ditemukan", baseSummary.Source)
	}

	allIngredients, err := s.ingredients.List(ctx, "", "")
	if err != nil {
		return SyncSummary{}, fmt.Errorf("list ingredients: %w", err)
	}
	ingByCode := make(map[string]ingredient.Ingredient, len(allIngredients))
	pihpsCodes := make([]string, 0, len(allIngredients))
	for _, ing := range allIngredients {
		if strings.HasPrefix(ing.ExternalCode, "com_") {
			ingByCode[ing.ExternalCode] = ing
			pihpsCodes = append(pihpsCodes, ing.ExternalCode)
		}
	}
	sort.Strings(pihpsCodes)

	allRegions, err := s.regions.List(ctx, "", "")
	if err != nil {
		return SyncSummary{}, fmt.Errorf("list regions: %w", err)
	}
	regByKey := make(map[string]region.Region, len(allRegions))
	for _, reg := range allRegions {
		regByKey[regionKey(reg.RegionLevel, reg.Name)] = reg
	}

	var batchInputs []priceobservation.UpsertInput
	for i, code := range pihpsCodes {
		if i > 0 {
			// Jeda singkat agar menghormati rate-limit IP pada harga-pangan.fly.dev
			select {
			case <-ctx.Done():
				return SyncSummary{}, ctx.Err()
			case <-time.After(200 * time.Millisecond):
			}
		}

		histResp, err := s.client.GetHistoryByProvinsi(ctx, code, province, days)
		if err != nil {
			return SyncSummary{}, fmt.Errorf("fetch history %s (%s): %w", code, province, err)
		}

		for _, item := range histResp.Data {
			ing, ok := ingByCode[item.Komoditas.ID]
			if !ok {
				continue
			}
			reg, ok := regByKey[regionKey(item.Wilayah.Level, item.Wilayah.Nama)]
			if !ok {
				continue
			}

			unit := NormalizeUnit(item.Komoditas.Satuan, "")
			if unit == "secukupnya" {
				unit = "kg"
			}

			for _, pt := range item.Riwayat {
				dateStr := strings.TrimSpace(pt.Tanggal)
				if dateStr == "" || pt.Harga <= 0 {
					continue
				}
				obsTime, err := time.Parse("2006-01-02", dateStr)
				if err != nil {
					continue
				}
				batchInputs = append(batchInputs, priceobservation.UpsertInput{
					IngredientID:     ing.ID,
					RegionID:         reg.ID,
					SourceID:         srcID,
					ExternalRecordID: fmt.Sprintf("%s|%s|%s|%s", item.Komoditas.ID, item.Wilayah.Level, item.Wilayah.Nama, dateStr),
					Price:            float64(pt.Harga),
					PriceQuantity:    1,
					PriceUnit:        unit,
					ObservedAt:       obsTime,
				})
			}
		}
	}

	upserted, err := s.prices.BulkUpsert(ctx, batchInputs)
	if err != nil {
		return SyncSummary{}, fmt.Errorf("bulk upsert history: %w", err)
	}

	s.invalidateCache()

	return SyncSummary{
		Province:            province,
		Source:              baseSummary.Source,
		ObservationDate:     baseSummary.ObservationDate,
		IngredientsUpserted: len(ingByCode),
		RegionsUpserted:     len(regByKey),
		PricesUpserted:      upserted,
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

func (s *PriceSync) loadAllLatestSnapshot(ctx context.Context) (LatestPricesResponse, error) {
	now := time.Now()

	s.cacheMu.RLock()
	cached := s.latestCache
	s.cacheMu.RUnlock()

	if cached != nil && now.Before(cached.expiresAt) {
		return cached.response, nil
	}

	// Singleflight lock: cegah thundering herd ke Neon saat cache dingin
	s.loadMu.Lock()
	defer s.loadMu.Unlock()

	now = time.Now()
	s.cacheMu.RLock()
	cached = s.latestCache
	s.cacheMu.RUnlock()
	if cached != nil && now.Before(cached.expiresAt) {
		return cached.response, nil
	}

	// Jalankan 4 query secara paralel (menghemat 4x latensi jaringan ke Neon)
	var (
		obsList []priceobservation.Observation
		ingList []ingredient.Ingredient
		regList []region.Region
		srcList []datasource.DataSource
	)

	g, gCtx := errgroup.WithContext(ctx)
	g.Go(func() error {
		var err error
		obsList, err = s.prices.ListLatest(gCtx, "", "")
		return err
	})
	g.Go(func() error {
		var err error
		ingList, err = s.ingredients.List(gCtx, "", "")
		return err
	})
	g.Go(func() error {
		var err error
		regList, err = s.regions.List(gCtx, "", "")
		return err
	})
	g.Go(func() error {
		var err error
		srcList, err = s.sources.List(gCtx)
		return err
	})

	if err := g.Wait(); err != nil {
		return LatestPricesResponse{}, err
	}

	ingMap := make(map[string]ingredient.Ingredient, len(ingList))
	for _, ing := range ingList {
		ingMap[ing.ID] = ing
	}

	regMap := make(map[string]region.Region, len(regList))
	for _, reg := range regList {
		regMap[reg.ID] = reg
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

	resp := LatestPricesResponse{
		Sumber:        sourceName,
		TanggalUpdate: latestFetched,
		Disclaimer:    DefaultDisclaimer,
		Total:         len(items),
		Data:          items,
	}

	s.cacheMu.Lock()
	s.latestCache = &cachedLatestSnapshot{
		response:  resp,
		expiresAt: time.Now().Add(defaultCacheTTL),
	}
	s.regionCache = &cachedRegions{
		items:     regList,
		expiresAt: time.Now().Add(defaultCacheTTL),
	}
	s.cacheMu.Unlock()

	return resp, nil
}

// ListLatestPrices menggabungkan observasi harga terbaru dengan metadata bahan, wilayah, dan sumber.
func (s *PriceSync) ListLatestPrices(ctx context.Context, filter LatestPriceFilter) (LatestPricesResponse, error) {
	snapshot, err := s.loadAllLatestSnapshot(ctx)
	if err != nil {
		return LatestPricesResponse{}, err
	}

	regionID := strings.TrimSpace(filter.RegionID)
	regionSearch := strings.ToLower(strings.TrimSpace(filter.RegionSearch))
	ingredientID := strings.TrimSpace(filter.IngredientID)
	search := strings.ToLower(strings.TrimSpace(filter.Search))
	category := strings.ToLower(strings.TrimSpace(filter.Category))

	if regionID == "" && regionSearch == "" && ingredientID == "" && search == "" && category == "" {
		return snapshot, nil
	}

	filtered := make([]LatestPriceItem, 0, len(snapshot.Data))
	for _, item := range snapshot.Data {
		if regionID != "" && item.RegionID != regionID {
			continue
		}
		if regionSearch != "" && !strings.Contains(strings.ToLower(item.RegionName), regionSearch) {
			continue
		}
		if ingredientID != "" && item.IngredientID != ingredientID {
			continue
		}
		if search != "" && !strings.Contains(strings.ToLower(item.IngredientName), search) {
			continue
		}
		if category != "" && strings.ToLower(item.Category) != category {
			continue
		}
		filtered = append(filtered, item)
	}

	return LatestPricesResponse{
		Sumber:        snapshot.Sumber,
		TanggalUpdate: snapshot.TanggalUpdate,
		Disclaimer:    snapshot.Disclaimer,
		Total:         len(filtered),
		Data:          filtered,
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

	cacheKey := strings.TrimSpace(ingredientID) + "|" + strings.TrimSpace(regionID)
	now := time.Now()

	s.cacheMu.RLock()
	cached := s.historyCache[cacheKey]
	s.cacheMu.RUnlock()

	var fullResp PriceHistoryResponse
	if cached != nil && now.Before(cached.expiresAt) {
		fullResp = cached.response
	} else {
		// Selalu ambil 90 hari sekali lalu cache, sehingga ganti tab 7/30/90 hari langsung dari memori
		since90 := now.UTC().AddDate(0, 0, -90)

		var (
			ing     ingredient.Ingredient
			reg     region.Region
			obsList []priceobservation.Observation
		)

		g, gCtx := errgroup.WithContext(ctx)
		g.Go(func() error {
			var err error
			ing, err = s.ingredients.GetByID(gCtx, ingredientID)
			return err
		})
		g.Go(func() error {
			var err error
			reg, err = s.regions.GetByID(gCtx, regionID)
			return err
		})
		g.Go(func() error {
			var err error
			obsList, err = s.prices.ListHistory(gCtx, ingredientID, regionID, since90)
			return err
		})

		if err := g.Wait(); err != nil {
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

		fullResp = PriceHistoryResponse{
			Sumber:     DefaultSourceName,
			Disclaimer: DefaultDisclaimer,
			Ingredient: ing,
			Region:     reg,
			History:    points,
		}

		s.cacheMu.Lock()
		s.historyCache[cacheKey] = &cachedHistory{
			response:  fullResp,
			expiresAt: time.Now().Add(defaultCacheTTL),
		}
		s.cacheMu.Unlock()
	}

	if days >= 90 {
		return fullResp, nil
	}

	cutoff := now.UTC().AddDate(0, 0, -days).Format("2006-01-02")
	sliced := make([]PriceHistoryPoint, 0, len(fullResp.History))
	for _, pt := range fullResp.History {
		if pt.Date >= cutoff {
			sliced = append(sliced, pt)
		}
	}

	return PriceHistoryResponse{
		Sumber:     fullResp.Sumber,
		Disclaimer: fullResp.Disclaimer,
		Ingredient: fullResp.Ingredient,
		Region:     fullResp.Region,
		History:    sliced,
	}, nil
}

func regionKey(level, name string) string {
	return strings.ToLower(strings.TrimSpace(level)) + "|" + strings.ToLower(strings.TrimSpace(name))
}
