package syncs

import (
	"context"
	"time"

	"budgetin/backend/internal/concepts/favorite"
	"budgetin/backend/internal/concepts/recipe"
)

type FavoriteSync struct {
	favorites    *favorite.Service
	recipes      *recipe.Service
	recipeBudget *RecipeBudgetSync
}

func NewFavoriteSync(
	favorites *favorite.Service,
	recipes *recipe.Service,
	recipeBudget *RecipeBudgetSync,
) *FavoriteSync {
	return &FavoriteSync{
		favorites:    favorites,
		recipes:      recipes,
		recipeBudget: recipeBudget,
	}
}

type FavoriteRecipeItem struct {
	RecipeID           string    `json:"recipe_id"`
	Name               string    `json:"name"`
	Description        string    `json:"description,omitempty"`
	ImageURL           string    `json:"image_url,omitempty"`
	CookTimeMinutes    int32     `json:"cook_time_minutes"`
	BaseServings       int32     `json:"base_servings"`
	SavedServings      int       `json:"saved_servings"`
	TargetServings     int       `json:"target_servings"`
	Categories         []string  `json:"categories"`
	EstimatedCost      float64   `json:"estimated_cost"`
	MatchedIngredients int       `json:"matched_ingredients"`
	TotalIngredients   int       `json:"total_ingredients"`
	FavoritedAt        time.Time `json:"favorited_at"`
}

// AddFavorite memastikan resep tersedia sebelum menyimpannya ke daftar favorit user beserta porsi pilihannya.
func (s *FavoriteSync) AddFavorite(ctx context.Context, userID, recipeID string, servings int32) (favorite.Favorite, error) {
	if _, err := s.recipes.GetByID(ctx, recipeID); err != nil {
		return favorite.Favorite{}, err
	}
	return s.favorites.Add(ctx, userID, recipeID, servings)
}

// UpdateFavoriteServings mengubah porsi tersimpan untuk satu resep lalu mengembalikan item lengkap dengan estimasi biaya baru.
func (s *FavoriteSync) UpdateFavoriteServings(
	ctx context.Context,
	userID, recipeID string,
	servings int32,
	regionID, regionSearch string,
) (FavoriteRecipeItem, error) {
	updated, err := s.favorites.UpdateServings(ctx, userID, recipeID, servings)
	if err != nil {
		return FavoriteRecipeItem{}, err
	}

	catalog, err := s.recipeBudget.loadCatalog(ctx)
	if err != nil {
		return FavoriteRecipeItem{}, err
	}

	targetRegion, fallbackRegion, err := resolveRegionsFromSlice(catalog.regions, regionID, regionSearch)
	if err != nil {
		return FavoriteRecipeItem{}, err
	}
	priceMap := buildPriceMapFromCatalog(catalog, targetRegion, fallbackRegion)

	var found recipe.Recipe
	var ok bool
	for _, rec := range catalog.recipes {
		if rec.ID == recipeID {
			found = rec
			ok = true
			break
		}
	}
	if !ok {
		return FavoriteRecipeItem{}, recipe.ErrNotFound
	}

	items := catalog.ingByRecipe[found.ID]
	cats := catalog.catsByRecipe[found.ID]
	if cats == nil {
		cats = []string{}
	}
	targetServings := int(updated.SavedServings)
	estCost, matchedCount := estimateRecipeCost(found.BaseServings, targetServings, items, priceMap)

	return FavoriteRecipeItem{
		RecipeID:           found.ID,
		Name:               found.Name,
		Description:        found.Description,
		ImageURL:           found.ImageURL,
		CookTimeMinutes:    found.CookTimeMinutes,
		BaseServings:       found.BaseServings,
		SavedServings:      targetServings,
		TargetServings:     targetServings,
		Categories:         cats,
		EstimatedCost:      estCost,
		MatchedIngredients: matchedCount,
		TotalIngredients:   len(items),
		FavoritedAt:        updated.CreatedAt,
	}, nil
}

func (s *FavoriteSync) RemoveFavorite(ctx context.Context, userID, recipeID string) error {
	return s.favorites.Remove(ctx, userID, recipeID)
}

// ListUserFavorites mengembalikan daftar resep favorit user lengkap dengan estimasi biaya PIHPS.
// Jika servingsOverride <= 0, masing-masing resep dihitung sesuai saved_servings miliknya sendiri.
func (s *FavoriteSync) ListUserFavorites(ctx context.Context, userID string, servingsOverride int, regionID, regionSearch string) ([]FavoriteRecipeItem, error) {
	favs, err := s.favorites.ListByUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	if len(favs) == 0 {
		return []FavoriteRecipeItem{}, nil
	}

	catalog, err := s.recipeBudget.loadCatalog(ctx)
	if err != nil {
		return nil, err
	}

	targetRegion, fallbackRegion, err := resolveRegionsFromSlice(catalog.regions, regionID, regionSearch)
	if err != nil {
		return nil, err
	}
	priceMap := buildPriceMapFromCatalog(catalog, targetRegion, fallbackRegion)

	recipeByID := make(map[string]recipe.Recipe, len(catalog.recipes))
	for _, rec := range catalog.recipes {
		recipeByID[rec.ID] = rec
	}

	out := make([]FavoriteRecipeItem, 0, len(favs))
	for _, f := range favs {
		rec, ok := recipeByID[f.RecipeID]
		if !ok {
			continue
		}
		items := catalog.ingByRecipe[rec.ID]
		cats := catalog.catsByRecipe[rec.ID]
		if cats == nil {
			cats = []string{}
		}
		savedServings := int(f.SavedServings)
		if savedServings <= 0 {
			savedServings = 2
		}
		targetServings := savedServings
		if servingsOverride > 0 {
			targetServings = servingsOverride
		}
		estCost, matchedCount := estimateRecipeCost(rec.BaseServings, targetServings, items, priceMap)
		out = append(out, FavoriteRecipeItem{
			RecipeID:           rec.ID,
			Name:               rec.Name,
			Description:        rec.Description,
			ImageURL:           rec.ImageURL,
			CookTimeMinutes:    rec.CookTimeMinutes,
			BaseServings:       rec.BaseServings,
			SavedServings:      savedServings,
			TargetServings:     targetServings,
			Categories:         cats,
			EstimatedCost:      estCost,
			MatchedIngredients: matchedCount,
			TotalIngredients:   len(items),
			FavoritedAt:        f.CreatedAt,
		})
	}
	return out, nil
}
