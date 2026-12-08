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
	RecipeID        string    `json:"recipe_id"`
	Name            string    `json:"name"`
	Description     string    `json:"description,omitempty"`
	ImageURL        string    `json:"image_url,omitempty"`
	CookTimeMinutes int32     `json:"cook_time_minutes"`
	BaseServings    int32     `json:"base_servings"`
	EstimatedCost   float64   `json:"estimated_cost"`
	FavoritedAt     time.Time `json:"favorited_at"`
}

// AddFavorite memastikan resep tersedia sebelum menyimpannya ke daftar favorit user.
func (s *FavoriteSync) AddFavorite(ctx context.Context, userID, recipeID string) (favorite.Favorite, error) {
	if _, err := s.recipes.GetByID(ctx, recipeID); err != nil {
		return favorite.Favorite{}, err
	}
	return s.favorites.Add(ctx, userID, recipeID)
}

func (s *FavoriteSync) RemoveFavorite(ctx context.Context, userID, recipeID string) error {
	return s.favorites.Remove(ctx, userID, recipeID)
}

// ListUserFavorites mengembalikan daftar resep favorit user lengkap dengan estimasi biaya.
func (s *FavoriteSync) ListUserFavorites(ctx context.Context, userID string, servings int, regionID, regionSearch string) ([]FavoriteRecipeItem, error) {
	favs, err := s.favorites.ListByUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	if len(favs) == 0 {
		return []FavoriteRecipeItem{}, nil
	}

	if servings <= 0 {
		servings = 2
	}

	targetRegion, fallbackRegion, err := s.recipeBudget.resolveTargetRegions(ctx, regionID, regionSearch)
	if err != nil {
		return nil, err
	}
	priceMap, err := s.recipeBudget.buildIngredientPriceMap(ctx, targetRegion, fallbackRegion)
	if err != nil {
		return nil, err
	}

	out := make([]FavoriteRecipeItem, 0, len(favs))
	for _, f := range favs {
		rec, err := s.recipes.GetByID(ctx, f.RecipeID)
		if err != nil {
			continue
		}
		items, err := s.recipes.ListIngredients(ctx, rec.ID)
		if err != nil {
			continue
		}
		estCost, _ := estimateRecipeCost(rec.BaseServings, servings, items, priceMap)
		out = append(out, FavoriteRecipeItem{
			RecipeID:        rec.ID,
			Name:            rec.Name,
			Description:     rec.Description,
			ImageURL:        rec.ImageURL,
			CookTimeMinutes: rec.CookTimeMinutes,
			BaseServings:    rec.BaseServings,
			EstimatedCost:   estCost,
			FavoritedAt:     f.CreatedAt,
		})
	}
	return out, nil
}
