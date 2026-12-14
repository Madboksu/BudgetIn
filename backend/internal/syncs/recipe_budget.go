package syncs

import (
	"context"
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"math"
	"os"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"budgetin/backend/internal/concepts/category"
	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"

	"golang.org/x/sync/errgroup"
)

type cachedRecipeCatalog struct {
	recipes        []recipe.Recipe
	ingByRecipe    map[string][]recipe.RecipeIngredient
	catsByRecipe   map[string][]string
	regions        []region.Region
	pricesByRegion map[string]map[string]float64
	expiresAt      time.Time
}

type RecipeBudgetSync struct {
	recipes     *recipe.Service
	categories  *category.Service
	ingredients *ingredient.Service
	regions     *region.Service
	sources     *datasource.Service
	prices      *priceobservation.Service

	cacheMu      sync.RWMutex
	loadMu       sync.Mutex
	catalogCache *cachedRecipeCatalog
}

func NewRecipeBudgetSync(
	recipes *recipe.Service,
	categories *category.Service,
	ingredients *ingredient.Service,
	regions *region.Service,
	sources *datasource.Service,
	prices *priceobservation.Service,
) *RecipeBudgetSync {
	return &RecipeBudgetSync{
		recipes:     recipes,
		categories:  categories,
		ingredients: ingredients,
		regions:     regions,
		sources:     sources,
		prices:      prices,
	}
}

type ImportSummary struct {
	RecipesImported          int   `json:"recipes_imported"`
	RecipeIngredientsCreated int   `json:"recipe_ingredients_created"`
	MatchedIngredients       int   `json:"matched_ingredients"`
	PantryStaples            int   `json:"pantry_staples"`
	UnmatchedIngredients     int   `json:"unmatched_ingredients"`
	DurationMs               int64 `json:"duration_ms"`
}

var csvCategoryLabel = map[string]string{
	"ayam":    "Olahan Ayam",
	"ikan":    "Olahan Ikan",
	"kambing": "Olahan Kambing",
	"sapi":    "Olahan Sapi",
	"tahu":    "Olahan Tahu",
	"telur":   "Olahan Telur",
	"tempe":   "Olahan Tempe",
	"udang":   "Olahan Udang",
}

// ImportCSV mengimpor resep dari dataset CSV (Indonesian_Food_Recipes.csv)
// dan memetakan bahan resep ke master ingredients PIHPS Bank Indonesia.
func (s *RecipeBudgetSync) ImportCSV(ctx context.Context, csvPath string, perCategoryLimit int) (ImportSummary, error) {
	started := time.Now()
	if perCategoryLimit <= 0 {
		perCategoryLimit = 15
	}

	// 1. Muat master ingredients PIHPS Bank Indonesia untuk pencocokan bahan resep
	allIngredients, err := s.ingredients.List(ctx, "", "")
	if err != nil {
		return ImportSummary{}, fmt.Errorf("list ingredients: %w", err)
	}

	resolveMatch := func(matchKey string) (string, bool) {
		switch {
		case strings.HasPrefix(matchKey, "pihps:"):
			kw := strings.TrimPrefix(matchKey, "pihps:")
			for _, ing := range allIngredients {
				if strings.HasPrefix(ing.ExternalCode, "com_") && strings.Contains(strings.ToLower(ing.Name), kw) {
					return ing.ID, true
				}
			}
		case strings.HasPrefix(matchKey, "siskaperbapo:"):
			kw := strings.TrimPrefix(matchKey, "siskaperbapo:")
			for _, ing := range allIngredients {
				if strings.HasPrefix(ing.ExternalCode, "siskaperbapo:") && strings.Contains(strings.ToLower(ing.Name), kw) {
					return ing.ID, true
				}
			}
		}
		return "", false
	}

	// 3. Buka & baca dataset CSV
	f, err := os.Open(csvPath)
	if err != nil {
		return ImportSummary{}, fmt.Errorf("open csv %s: %w", csvPath, err)
	}
	defer func() { _ = f.Close() }()

	reader := csv.NewReader(f)
	reader.FieldsPerRecord = -1
	reader.LazyQuotes = true

	header, err := reader.Read()
	if err != nil {
		return ImportSummary{}, fmt.Errorf("read csv header: %w", err)
	}
	colIdx := make(map[string]int, len(header))
	for i, h := range header {
		colIdx[strings.TrimSpace(strings.TrimPrefix(h, "\ufeff"))] = i
	}

	type csvCandidate struct {
		externalID  string
		title       string
		ingredients string
		steps       string
		loves       int
		rawCategory string
		totalSteps  int
	}

	byCat := make(map[string][]csvCandidate)
	for {
		rec, err := reader.Read()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			continue
		}

		title := csvCell(rec, colIdx, "Title")
		ingRaw := csvCell(rec, colIdx, "Ingredients")
		steps := csvCell(rec, colIdx, "Steps")
		urlStr := csvCell(rec, colIdx, "URL")
		rawCat := strings.ToLower(csvCell(rec, colIdx, "Category"))
		loves, _ := strconv.Atoi(csvCell(rec, colIdx, "Loves"))
		totalSteps, _ := strconv.Atoi(csvCell(rec, colIdx, "Total Steps"))

		if title == "" || ingRaw == "" || rawCat == "" {
			continue
		}
		extID := urlStr
		if extID == "" {
			extID = "csv:" + strings.ToLower(title)
		}

		byCat[rawCat] = append(byCat[rawCat], csvCandidate{
			externalID:  extID,
			title:       title,
			ingredients: ingRaw,
			steps:       steps,
			loves:       loves,
			rawCategory: rawCat,
			totalSteps:  totalSteps,
		})
	}

	// 4. Upsert kategori "Masakan Rumahan"
	catMap := make(map[string]category.Category)
	rumahanCat, err := s.categories.Upsert(ctx, "Masakan Rumahan", "Menu masakan rumahan sehari-hari yang hemat dan praktis")
	if err != nil {
		return ImportSummary{}, fmt.Errorf("upsert category Masakan Rumahan: %w", err)
	}
	catMap["Masakan Rumahan"] = rumahanCat

	var summary ImportSummary

	// Urutkan kategori agar deterministik
	catKeys := make([]string, 0, len(byCat))
	for k := range byCat {
		catKeys = append(catKeys, k)
	}
	sort.Strings(catKeys)

	for _, rawCat := range catKeys {
		label, ok := csvCategoryLabel[rawCat]
		if !ok {
			label = "Olahan " + strings.ToUpper(rawCat[:1]) + rawCat[1:]
		}
		catObj, err := s.categories.Upsert(ctx, label, "Kumpulan resep "+strings.ToLower(label))
		if err != nil {
			return ImportSummary{}, fmt.Errorf("upsert category %s: %w", label, err)
		}
		catMap[label] = catObj

		candidates := byCat[rawCat]
		// Prioritaskan resep populer (Loves tertinggi) dengan jumlah bahan wajar
		sort.Slice(candidates, func(i, j int) bool {
			return candidates[i].loves > candidates[j].loves
		})

		importedInCat := 0
		for _, c := range candidates {
			if importedInCat >= perCategoryLimit {
				break
			}

			parsed := ParseIngredientsField(c.ingredients)
			if len(parsed) < 3 || len(parsed) > 16 {
				continue
			}

			var recInputs []recipe.RecipeIngredientInput
			matchedHere := 0
			pantryHere := 0
			unmatchedHere := 0

			for _, p := range parsed {
				ingID, ok := resolveMatch(p.MatchKey)
				status := p.MatchStatus
				if status == "matched" && !ok {
					status = "unmatched"
				}
				switch status {
				case "matched":
					matchedHere++
				case "pantry_staple":
					pantryHere++
				default:
					unmatchedHere++
				}

				recInputs = append(recInputs, recipe.RecipeIngredientInput{
					IngredientID:      ingID,
					RawIngredientName: p.RawName,
					Quantity:          p.Quantity,
					Unit:              p.Unit,
					MatchStatus:       status,
				})
			}

			// Pastikan minimal ada 2 bahan utama yang ter-match agar estimasi harga realistis
			if matchedHere < 2 {
				continue
			}

			cookTime := int32(15 + c.totalSteps*5)
			if cookTime < 15 {
				cookTime = 15
			}
			if cookTime > 60 {
				cookTime = 60
			}

			desc := buildShortDescription(c.title, label, parsed)
			savedRec, err := s.recipes.UpsertByExternalID(ctx, recipe.UpsertRecipeInput{
				ExternalRecipeID: c.externalID,
				Name:             c.title,
				Description:      desc,
				Steps:            c.steps,
				MealType:         "main",
				BaseServings:     2,
				CookTimeMinutes:  cookTime,
			})
			if err != nil {
				return ImportSummary{}, fmt.Errorf("upsert recipe %q: %w", c.title, err)
			}

			if err := s.recipes.ReplaceIngredients(ctx, savedRec.ID, recInputs); err != nil {
				return ImportSummary{}, fmt.Errorf("replace ingredients for %q: %w", c.title, err)
			}

			if err := s.categories.AssignToRecipe(ctx, savedRec.ID, catObj.ID); err != nil {
				return ImportSummary{}, fmt.Errorf("assign category %s: %w", label, err)
			}
			if rawCat == "tahu" || rawCat == "tempe" || rawCat == "telur" || rawCat == "ayam" {
				_ = s.categories.AssignToRecipe(ctx, savedRec.ID, rumahanCat.ID)
			}

			importedInCat++
			summary.RecipesImported++
			summary.RecipeIngredientsCreated += len(recInputs)
			summary.MatchedIngredients += matchedHere
			summary.PantryStaples += pantryHere
			summary.UnmatchedIngredients += unmatchedHere
		}
	}

	s.invalidateCatalogCache()
	summary.DurationMs = time.Since(started).Milliseconds()
	return summary, nil
}

func (s *RecipeBudgetSync) invalidateCatalogCache() {
	s.cacheMu.Lock()
	s.catalogCache = nil
	s.cacheMu.Unlock()
}

// WarmCache memanaskan cache katalog resep & harga di latar belakang saat server mulai berjalan.
func (s *RecipeBudgetSync) WarmCache(ctx context.Context) {
	_, _ = s.loadCatalog(ctx)
}

func (s *RecipeBudgetSync) loadCatalog(ctx context.Context) (*cachedRecipeCatalog, error) {
	now := time.Now()
	s.cacheMu.RLock()
	cached := s.catalogCache
	s.cacheMu.RUnlock()

	if cached != nil && now.Before(cached.expiresAt) {
		return cached, nil
	}

	// Singleflight lock: cegah request paralel saat cache dingin memukul Neon berkali-kali
	s.loadMu.Lock()
	defer s.loadMu.Unlock()

	now = time.Now()
	s.cacheMu.RLock()
	cached = s.catalogCache
	s.cacheMu.RUnlock()
	if cached != nil && now.Before(cached.expiresAt) {
		return cached, nil
	}

	var (
		recipes    []recipe.Recipe
		allRecIngs []recipe.RecipeIngredient
		cats       []category.Category
		mappings   []category.RecipeCategoryMapping
		regions    []region.Region
		allObs     []priceobservation.Observation
	)

	// Muat seluruh katalog resep & harga terbaru secara paralel dalam 1 round-trip
	g, gCtx := errgroup.WithContext(ctx)
	g.Go(func() error {
		var err error
		recipes, err = s.recipes.List(gCtx, "", "")
		return err
	})
	g.Go(func() error {
		var err error
		allRecIngs, err = s.recipes.ListAllIngredients(gCtx)
		return err
	})
	g.Go(func() error {
		var err error
		cats, err = s.categories.List(gCtx)
		return err
	})
	g.Go(func() error {
		var err error
		mappings, err = s.categories.ListAllMappings(gCtx)
		return err
	})
	g.Go(func() error {
		var err error
		regions, err = s.regions.List(gCtx, "", "")
		return err
	})
	g.Go(func() error {
		var err error
		allObs, err = s.prices.ListLatest(gCtx, "", "")
		return err
	})

	if err := g.Wait(); err != nil {
		return nil, err
	}

	ingByRecipe := make(map[string][]recipe.RecipeIngredient, len(recipes))
	for _, ri := range allRecIngs {
		ingByRecipe[ri.RecipeID] = append(ingByRecipe[ri.RecipeID], ri)
	}

	catNameByID := make(map[string]string, len(cats))
	for _, c := range cats {
		catNameByID[c.ID] = c.Name
	}

	catsByRecipe := make(map[string][]string, len(recipes))
	for _, m := range mappings {
		if name, ok := catNameByID[m.CategoryID]; ok {
			catsByRecipe[m.RecipeID] = append(catsByRecipe[m.RecipeID], name)
		}
	}

	pricesByRegion := make(map[string]map[string]float64, len(regions))
	for _, o := range allObs {
		qty := o.PriceQuantity
		if qty <= 0 {
			qty = 1
		}
		if pricesByRegion[o.RegionID] == nil {
			pricesByRegion[o.RegionID] = make(map[string]float64)
		}
		pricesByRegion[o.RegionID][o.IngredientID] = o.Price / qty
	}

	fresh := &cachedRecipeCatalog{
		recipes:        recipes,
		ingByRecipe:    ingByRecipe,
		catsByRecipe:   catsByRecipe,
		regions:        regions,
		pricesByRegion: pricesByRegion,
		expiresAt:      time.Now().Add(defaultCacheTTL),
	}

	s.cacheMu.Lock()
	s.catalogCache = fresh
	s.cacheMu.Unlock()

	return fresh, nil
}

func resolveRegionsFromSlice(regions []region.Region, regionID, regionSearch string) (*region.Region, *region.Region, error) {
	var target *region.Region
	var fallback *region.Region

	trimmedID := strings.TrimSpace(regionID)
	searchLower := strings.ToLower(strings.TrimSpace(regionSearch))
	provLower := strings.ToLower(DefaultTargetProvince)

	for i := range regions {
		r := regions[i]
		if strings.EqualFold(r.RegionLevel, "provinsi") && strings.ToLower(r.Name) == provLower {
			copyR := r
			fallback = &copyR
		}
		if trimmedID != "" && r.ID == trimmedID {
			copyR := r
			target = &copyR
		} else if trimmedID == "" && searchLower != "" && target == nil && strings.Contains(strings.ToLower(r.Name), searchLower) {
			copyR := r
			target = &copyR
		}
	}

	if trimmedID != "" && target == nil {
		return nil, nil, region.ErrNotFound
	}
	if target == nil {
		target = fallback
	}
	return target, fallback, nil
}

func buildPriceMapFromCatalog(cat *cachedRecipeCatalog, target, fallback *region.Region) map[string]float64 {
	pricePerUnit := make(map[string]float64)
	if fallback != nil {
		for ingID, price := range cat.pricesByRegion[fallback.ID] {
			pricePerUnit[ingID] = price
		}
	}
	if target != nil && (fallback == nil || target.ID != fallback.ID) {
		for ingID, price := range cat.pricesByRegion[target.ID] {
			pricePerUnit[ingID] = price
		}
	}
	return pricePerUnit
}

type RecommendFilter struct {
	Budget       float64 // 0 berarti tanpa batas budget (tampilkan semua)
	Servings     int     // default 2
	RegionID     string
	RegionSearch string // mis. "Surabaya"
	Search       string
	Category     string
	SortBy       string // "cheapest" (default), "most_expensive", "fastest", "name"
	Limit        int    // default 50
}

type RecommendedRecipe struct {
	ID                 string   `json:"id"`
	Name               string   `json:"name"`
	Description        string   `json:"description,omitempty"`
	ImageURL           string   `json:"image_url,omitempty"`
	CookTimeMinutes    int32    `json:"cook_time_minutes"`
	BaseServings       int32    `json:"base_servings"`
	TargetServings     int      `json:"target_servings"`
	Categories         []string `json:"categories"`
	EstimatedCost      float64  `json:"estimated_cost"`
	Savings            float64  `json:"savings,omitempty"`
	MatchedIngredients int      `json:"matched_ingredients"`
	TotalIngredients   int      `json:"total_ingredients"`
}

type RecommendResponse struct {
	Budget        float64             `json:"budget"`
	Servings      int                 `json:"servings"`
	Region        *region.Region      `json:"region,omitempty"`
	SumberHarga   string              `json:"sumber_harga"`
	Total         int                 `json:"total"`
	Data          []RecommendedRecipe `json:"data"`
}

// RecommendRecipes menghitung estimasi harga resep secara dinamis sesuai budget, porsi, dan wilayah belanja.
func (s *RecipeBudgetSync) RecommendRecipes(ctx context.Context, filter RecommendFilter) (RecommendResponse, error) {
	servings := filter.Servings
	if servings <= 0 {
		servings = 2
	}
	limit := filter.Limit
	if limit <= 0 {
		limit = 50
	}

	catalog, err := s.loadCatalog(ctx)
	if err != nil {
		return RecommendResponse{}, err
	}

	targetRegion, fallbackRegion, err := resolveRegionsFromSlice(catalog.regions, filter.RegionID, filter.RegionSearch)
	if err != nil {
		return RecommendResponse{}, err
	}

	priceByIngredient := buildPriceMapFromCatalog(catalog, targetRegion, fallbackRegion)

	searchLower := strings.ToLower(strings.TrimSpace(filter.Search))
	catFilter := strings.ToLower(strings.TrimSpace(filter.Category))
	results := make([]RecommendedRecipe, 0, len(catalog.recipes))

	for _, rec := range catalog.recipes {
		recCats := catalog.catsByRecipe[rec.ID]
		if catFilter != "" && !containsCategory(recCats, catFilter) {
			continue
		}

		items := catalog.ingByRecipe[rec.ID]
		if searchLower != "" {
			matchedText := strings.Contains(strings.ToLower(rec.Name), searchLower)
			if !matchedText {
				for _, it := range items {
					if strings.Contains(strings.ToLower(it.RawIngredientName), searchLower) {
						matchedText = true
						break
					}
				}
			}
			if !matchedText {
				continue
			}
		}

		estCost, matched := estimateRecipeCost(rec.BaseServings, servings, items, priceByIngredient)
		if estCost <= 0 {
			continue
		}

		if filter.Budget > 0 && estCost > filter.Budget {
			continue
		}

		var savings float64
		if filter.Budget > 0 {
			savings = filter.Budget - estCost
		}

		results = append(results, RecommendedRecipe{
			ID:                 rec.ID,
			Name:               rec.Name,
			Description:        rec.Description,
			ImageURL:           rec.ImageURL,
			CookTimeMinutes:    rec.CookTimeMinutes,
			BaseServings:       rec.BaseServings,
			TargetServings:     servings,
			Categories:         recCats,
			EstimatedCost:      estCost,
			Savings:            savings,
			MatchedIngredients: matched,
			TotalIngredients:   len(items),
		})
	}

	switch strings.ToLower(strings.TrimSpace(filter.SortBy)) {
	case "most_expensive":
		sort.Slice(results, func(i, j int) bool { return results[i].EstimatedCost > results[j].EstimatedCost })
	case "fastest":
		sort.Slice(results, func(i, j int) bool {
			if results[i].CookTimeMinutes != results[j].CookTimeMinutes {
				return results[i].CookTimeMinutes < results[j].CookTimeMinutes
			}
			return results[i].EstimatedCost < results[j].EstimatedCost
		})
	case "name":
		sort.Slice(results, func(i, j int) bool { return results[i].Name < results[j].Name })
	default: // "cheapest" ("Paling Hemat")
		sort.Slice(results, func(i, j int) bool {
			if results[i].EstimatedCost != results[j].EstimatedCost {
				return results[i].EstimatedCost < results[j].EstimatedCost
			}
			return results[i].Name < results[j].Name
		})
	}

	if len(results) > limit {
		results = results[:limit]
	}

	return RecommendResponse{
		Budget:      filter.Budget,
		Servings:    servings,
		Region:      targetRegion,
		SumberHarga: DefaultSourceName,
		Total:       len(results),
		Data:        results,
	}, nil
}

type RecipeIngredientDetail struct {
	RawName        string  `json:"raw_name"`
	ScaledQuantity float64 `json:"scaled_quantity"`
	Unit           string  `json:"unit"`
	MatchStatus    string  `json:"match_status"`
	IngredientID   string  `json:"ingredient_id,omitempty"`
	EstimatedPrice float64 `json:"estimated_price"`
}

type RecipeDetailResponse struct {
	Recipe         recipe.Recipe            `json:"recipe"`
	TargetServings int                      `json:"target_servings"`
	Region         *region.Region           `json:"region,omitempty"`
	Categories     []string                 `json:"categories"`
	EstimatedCost  float64                  `json:"estimated_cost"`
	Ingredients    []RecipeIngredientDetail `json:"ingredients"`
	SumberHarga    string                   `json:"sumber_harga"`
}

func (s *RecipeBudgetSync) GetRecipeDetail(ctx context.Context, recipeID string, servings int, regionID, regionSearch string) (RecipeDetailResponse, error) {
	if servings <= 0 {
		servings = 2
	}

	// Gunakan in-memory catalog cache agar detail resep merespons < 1 ms
	// (menghindari 7-8 sequential round-trip ke Neon PostgreSQL)
	if catalog, err := s.loadCatalog(ctx); err == nil {
		var found recipe.Recipe
		var ok bool
		for _, rec := range catalog.recipes {
			if rec.ID == recipeID {
				found = rec
				ok = true
				break
			}
		}
		if ok {
			targetRegion, fallbackRegion, err := resolveRegionsFromSlice(catalog.regions, regionID, regionSearch)
			if err != nil {
				return RecipeDetailResponse{}, err
			}
			priceMap := buildPriceMapFromCatalog(catalog, targetRegion, fallbackRegion)
			items := catalog.ingByRecipe[found.ID]
			recCats := catalog.catsByRecipe[found.ID]
			if recCats == nil {
				recCats = []string{}
			}
			return buildRecipeDetailResponse(found, servings, targetRegion, recCats, items, priceMap), nil
		}
	}

	rec, err := s.recipes.GetByID(ctx, recipeID)
	if err != nil {
		return RecipeDetailResponse{}, err
	}

	targetRegion, fallbackRegion, err := s.resolveTargetRegions(ctx, regionID, regionSearch)
	if err != nil {
		return RecipeDetailResponse{}, err
	}
	priceMap, err := s.buildIngredientPriceMap(ctx, targetRegion, fallbackRegion)
	if err != nil {
		return RecipeDetailResponse{}, err
	}

	items, err := s.recipes.ListIngredients(ctx, rec.ID)
	if err != nil {
		return RecipeDetailResponse{}, err
	}

	catIDs, err := s.categories.ListCategoryIDsForRecipe(ctx, rec.ID)
	if err != nil {
		return RecipeDetailResponse{}, err
	}
	allCats, err := s.categories.List(ctx)
	if err != nil {
		return RecipeDetailResponse{}, err
	}
	catNameByID := make(map[string]string, len(allCats))
	for _, c := range allCats {
		catNameByID[c.ID] = c.Name
	}
	recCats := make([]string, 0, len(catIDs))
	for _, cid := range catIDs {
		if name, ok := catNameByID[cid]; ok {
			recCats = append(recCats, name)
		}
	}

	return buildRecipeDetailResponse(rec, servings, targetRegion, recCats, items, priceMap), nil
}

func buildRecipeDetailResponse(
	rec recipe.Recipe,
	servings int,
	targetRegion *region.Region,
	recCats []string,
	items []recipe.RecipeIngredient,
	priceMap map[string]float64,
) RecipeDetailResponse {
	baseServ := float64(rec.BaseServings)
	if baseServ <= 0 {
		baseServ = 2
	}
	scale := float64(servings) / baseServ

	details := make([]RecipeIngredientDetail, 0, len(items))
	rawTotal := 0.0
	for _, it := range items {
		scaledQty := math.Round(it.Quantity*scale*100) / 100
		est := 0.0
		if it.IngredientID != "" {
			if unitPrice, ok := priceMap[it.IngredientID]; ok {
				kg := it.Quantity * scale * UnitToKg(it.Unit, it.RawIngredientName)
				est = math.Round(kg * unitPrice)
				rawTotal += est
			}
		}
		details = append(details, RecipeIngredientDetail{
			RawName:        it.RawIngredientName,
			ScaledQuantity: scaledQty,
			Unit:           it.Unit,
			MatchStatus:    it.MatchStatus,
			IngredientID:   it.IngredientID,
			EstimatedPrice: est,
		})
	}

	return RecipeDetailResponse{
		Recipe:         rec,
		TargetServings: servings,
		Region:         targetRegion,
		Categories:     recCats,
		EstimatedCost:  roundTo500(rawTotal),
		Ingredients:    details,
		SumberHarga:    DefaultSourceName,
	}
}

func (s *RecipeBudgetSync) resolveTargetRegions(ctx context.Context, regionID, regionSearch string) (*region.Region, *region.Region, error) {
	var target *region.Region
	if strings.TrimSpace(regionID) != "" {
		r, err := s.regions.GetByID(ctx, regionID)
		if err != nil {
			return nil, nil, err
		}
		target = &r
	} else if strings.TrimSpace(regionSearch) != "" {
		list, err := s.regions.List(ctx, "", regionSearch)
		if err != nil {
			return nil, nil, err
		}
		if len(list) > 0 {
			r := list[0]
			target = &r
		}
	}

	var fallback *region.Region
	if prov, err := s.regions.GetByLevelAndName(ctx, "provinsi", DefaultTargetProvince); err == nil {
		fallback = &prov
	}
	if target == nil {
		target = fallback
	}
	return target, fallback, nil
}

func (s *RecipeBudgetSync) buildIngredientPriceMap(ctx context.Context, target, fallback *region.Region) (map[string]float64, error) {
	pricePerUnit := make(map[string]float64)

	// Muat fallback provinsi Jawa Timur dulu (PIHPS Bank Indonesia)
	if fallback != nil {
		obs, err := s.prices.ListLatest(ctx, fallback.ID, "")
		if err != nil {
			return nil, err
		}
		for _, o := range obs {
			qty := o.PriceQuantity
			if qty <= 0 {
				qty = 1
			}
			pricePerUnit[o.IngredientID] = o.Price / qty
		}
	}

	// Override dengan harga kota pilihan user (mis. Kota Surabaya) jika tersedia
	if target != nil && (fallback == nil || target.ID != fallback.ID) {
		obs, err := s.prices.ListLatest(ctx, target.ID, "")
		if err != nil {
			return nil, err
		}
		for _, o := range obs {
			qty := o.PriceQuantity
			if qty <= 0 {
				qty = 1
			}
			pricePerUnit[o.IngredientID] = o.Price / qty
		}
	}

	return pricePerUnit, nil
}

func estimateRecipeCost(baseServings int32, targetServings int, items []recipe.RecipeIngredient, priceMap map[string]float64) (float64, int) {
	base := float64(baseServings)
	if base <= 0 {
		base = 2
	}
	scale := float64(targetServings) / base

	total := 0.0
	matched := 0
	for _, it := range items {
		if it.IngredientID == "" {
			continue
		}
		unitPrice, ok := priceMap[it.IngredientID]
		if !ok {
			continue
		}
		kg := it.Quantity * scale * UnitToKg(it.Unit, it.RawIngredientName)
		total += kg * unitPrice
		matched++
	}

	if total <= 0 {
		return 0, matched
	}
	return roundTo500(total), matched
}

func roundTo500(v float64) float64 {
	if v <= 0 {
		return 0
	}
	rounded := math.Round(v/500) * 500
	if rounded < 500 {
		return 500
	}
	return rounded
}

func containsCategory(cats []string, targetLower string) bool {
	for _, c := range cats {
		if strings.Contains(strings.ToLower(c), targetLower) {
			return true
		}
	}
	return false
}

func csvCell(rec []string, idx map[string]int, col string) string {
	i, ok := idx[col]
	if !ok || i >= len(rec) {
		return ""
	}
	return strings.TrimSpace(rec[i])
}

func buildShortDescription(title, categoryLabel string, parsed []ParsedIngredient) string {
	var mainNames []string
	for _, p := range parsed {
		if p.MatchStatus == "matched" {
			mainNames = append(mainNames, strings.ToLower(p.RawName))
			if len(mainNames) == 3 {
				break
			}
		}
	}
	if len(mainNames) == 0 {
		return fmt.Sprintf("Resep %s (%s) yang praktis dan hemat.", title, categoryLabel)
	}
	return fmt.Sprintf("Menu %s dengan bahan utama %s.", strings.ToLower(categoryLabel), strings.Join(mainNames, ", "))
}
