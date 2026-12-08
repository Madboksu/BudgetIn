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
	"time"

	"budgetin/backend/internal/concepts/category"
	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
)

const LocalSourceName = "Estimasi Pasar Lokal"

type RecipeBudgetSync struct {
	recipes     *recipe.Service
	categories  *category.Service
	ingredients *ingredient.Service
	regions     *region.Service
	sources     *datasource.Service
	prices      *priceobservation.Service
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
	LocalBaselineSeeded      int   `json:"local_baseline_seeded"`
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

// ImportCSV mengimpor resep dari dataset CSV (Indonesian_Food_Recipes.csv),
// sekaligus men-seed harga estimasi bahan non-PIHPS (tahu, tempe, ikan, dll.)
// dan memetakan bahan resep ke master ingredients.
func (s *RecipeBudgetSync) ImportCSV(ctx context.Context, csvPath string, perCategoryLimit int) (ImportSummary, error) {
	started := time.Now()
	if perCategoryLimit <= 0 {
		perCategoryLimit = 15
	}

	// 1. Seed harga estimasi lokal untuk bahan non-PIHPS (tahu, tempe, ikan, kecap, dll.)
	localCount, err := s.seedLocalBaselinePrices(ctx)
	if err != nil {
		return ImportSummary{}, fmt.Errorf("seed local baseline prices: %w", err)
	}

	// 2. Muat semua master ingredients (PIHPS + lokal) untuk pencocokan bahan resep
	allIngredients, err := s.ingredients.List(ctx, "", "")
	if err != nil {
		return ImportSummary{}, fmt.Errorf("list ingredients: %w", err)
	}
	ingByExtCode := make(map[string]ingredient.Ingredient, len(allIngredients))
	for _, ing := range allIngredients {
		if ing.ExternalCode != "" {
			ingByExtCode[ing.ExternalCode] = ing
		}
	}

	resolveMatch := func(matchKey string) (string, bool) {
		if matchKey == "" {
			return "", false
		}
		if strings.HasPrefix(matchKey, "local_") {
			if ing, ok := ingByExtCode[matchKey]; ok {
				return ing.ID, true
			}
			return "", false
		}
		if strings.HasPrefix(matchKey, "pihps:") {
			kw := strings.TrimPrefix(matchKey, "pihps:")
			for _, ing := range allIngredients {
				if strings.HasPrefix(ing.ExternalCode, "com_") && strings.Contains(strings.ToLower(ing.Name), kw) {
					return ing.ID, true
				}
			}
			// Fallback: cari di semua ingredient by nama
			for _, ing := range allIngredients {
				if strings.Contains(strings.ToLower(ing.Name), kw) {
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
	summary.LocalBaselineSeeded = localCount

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

	summary.DurationMs = time.Since(started).Milliseconds()
	return summary, nil
}

func (s *RecipeBudgetSync) seedLocalBaselinePrices(ctx context.Context) (int, error) {
	src, err := s.sources.Upsert(ctx, datasource.UpsertInput{
		Name:        LocalSourceName,
		SourceType:  "local_estimate",
		Description: "Estimasi rata-rata harga pasar tradisional Jawa Timur untuk bahan masakan non-PIHPS (tahu, tempe, ikan, sayuran, bumbu).",
		SourceURL:   "internal://budgetin/local-baseline",
	})
	if err != nil {
		return 0, err
	}

	jatim, err := s.regions.Upsert(ctx, region.UpsertInput{
		Name:        DefaultTargetProvince,
		RegionLevel: "provinsi",
	})
	if err != nil {
		return 0, err
	}

	obsDate := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	count := 0
	for _, b := range LocalBaselineIngredients {
		ing, err := s.ingredients.UpsertByExternalCode(ctx, ingredient.CreateInput{
			Name:         b.Name,
			Category:     b.Category,
			BaseUnit:     b.BaseUnit,
			ExternalCode: b.ExternalCode,
		})
		if err != nil {
			return count, err
		}
		_, err = s.prices.Upsert(ctx, priceobservation.UpsertInput{
			IngredientID:     ing.ID,
			RegionID:         jatim.ID,
			SourceID:         src.ID,
			ExternalRecordID: "baseline|" + b.ExternalCode,
			Price:            b.DefaultPrice,
			PriceQuantity:    1,
			PriceUnit:        b.BaseUnit,
			ObservedAt:       obsDate,
		})
		if err != nil {
			return count, err
		}
		count++
	}
	return count, nil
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

	targetRegion, fallbackRegion, err := s.resolveTargetRegions(ctx, filter.RegionID, filter.RegionSearch)
	if err != nil {
		return RecommendResponse{}, err
	}

	priceByIngredient, err := s.buildIngredientPriceMap(ctx, targetRegion, fallbackRegion)
	if err != nil {
		return RecommendResponse{}, err
	}

	recipes, err := s.recipes.List(ctx, filter.Search, "")
	if err != nil {
		return RecommendResponse{}, err
	}
	allRecIngs, err := s.recipes.ListAllIngredients(ctx)
	if err != nil {
		return RecommendResponse{}, err
	}
	ingByRecipe := make(map[string][]recipe.RecipeIngredient)
	for _, ri := range allRecIngs {
		ingByRecipe[ri.RecipeID] = append(ingByRecipe[ri.RecipeID], ri)
	}

	cats, err := s.categories.List(ctx)
	if err != nil {
		return RecommendResponse{}, err
	}
	catNameByID := make(map[string]string, len(cats))
	for _, c := range cats {
		catNameByID[c.ID] = c.Name
	}

	mappings, err := s.categories.ListAllMappings(ctx)
	if err != nil {
		return RecommendResponse{}, err
	}
	catsByRecipe := make(map[string][]string)
	for _, m := range mappings {
		if name, ok := catNameByID[m.CategoryID]; ok {
			catsByRecipe[m.RecipeID] = append(catsByRecipe[m.RecipeID], name)
		}
	}

	catFilter := strings.ToLower(strings.TrimSpace(filter.Category))
	results := make([]RecommendedRecipe, 0, len(recipes))

	for _, rec := range recipes {
		recCats := catsByRecipe[rec.ID]
		if catFilter != "" && !containsCategory(recCats, catFilter) {
			continue
		}

		items := ingByRecipe[rec.ID]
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
		SumberHarga: DefaultSourceName + " & " + LocalSourceName,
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
		SumberHarga:    DefaultSourceName + " & " + LocalSourceName,
	}, nil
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

	// Muat fallback provinsi Jawa Timur dulu (termasuk harga Estimasi Pasar Lokal)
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
