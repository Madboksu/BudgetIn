package api

import (
	"context"
	"net/http"
	"time"

	"budgetin/backend/internal/auth"
	"budgetin/backend/internal/concepts/category"
	"budgetin/backend/internal/concepts/datasource"
	"budgetin/backend/internal/concepts/favorite"
	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
)

func NewRouter(pool *pgxpool.Pool) http.Handler {
	r := chi.NewRouter()

	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(45 * time.Second))
	r.Use(CORSMiddleware)

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		if err := pool.Ping(r.Context()); err != nil {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{
				"status":   "error",
				"database": "disconnected",
			})
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{
			"status":   "ok",
			"database": "connected",
		})
	})

	authSvc := auth.NewService(pool)
	authHandler := NewAuthHandler(authSvc)

	ingredientSvc := ingredient.NewService(pool)
	regionSvc := region.NewService(pool)
	sourceSvc := datasource.NewService(pool)
	priceSvc := priceobservation.NewService(pool)
	recipeSvc := recipe.NewService(pool)
	categorySvc := category.NewService(pool)
	favoriteSvc := favorite.NewService(pool)

	priceSync := syncs.NewPriceSync(
		syncs.NewPriceEngineClient(""),
		ingredientSvc,
		regionSvc,
		sourceSvc,
		priceSvc,
	)

	recipeBudgetSync := syncs.NewRecipeBudgetSync(
		recipeSvc,
		categorySvc,
		ingredientSvc,
		regionSvc,
		sourceSvc,
		priceSvc,
	)

	favoriteSync := syncs.NewFavoriteSync(
		favoriteSvc,
		recipeSvc,
		recipeBudgetSync,
	)

	// Panaskan cache harga & resep di latar belakang agar request pertama langsung cepat
	if pool != nil {
		go func() {
			warmCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			priceSync.WarmCache(warmCtx)
			recipeBudgetSync.WarmCache(warmCtx)
		}()
	}

	ingredientHandler := NewIngredientHandler(ingredientSvc)
	priceHandler := NewPriceHandler(regionSvc, priceSync)
	recipeHandler := NewRecipeHandler(categorySvc, recipeBudgetSync)
	favoriteHandler := NewFavoriteHandler(favoriteSync)

	r.Route("/api/v1", func(r chi.Router) {
		r.Route("/auth", func(r chi.Router) {
			r.Post("/register", authHandler.Register)
			r.Post("/login", authHandler.Login)
			r.Post("/logout", authHandler.Logout)

			r.Group(func(r chi.Router) {
				r.Use(authHandler.RequireAuth)
				r.Get("/me", authHandler.Me)
			})
		})

		r.Route("/ingredients", func(r chi.Router) {
			r.Get("/", ingredientHandler.List)
			r.Get("/{id}", ingredientHandler.GetByID)

			r.Group(func(r chi.Router) {
				r.Use(authHandler.RequireAuth)
				r.Use(RequireRole("admin", "contributor"))
				r.Post("/", ingredientHandler.Create)
				r.Put("/{id}", ingredientHandler.Update)
			})

			r.Group(func(r chi.Router) {
				r.Use(authHandler.RequireAuth)
				r.Use(RequireRole("admin"))
				r.Delete("/{id}", ingredientHandler.Delete)
			})
		})

		r.Get("/regions", priceHandler.ListRegions)

		r.Route("/prices", func(r chi.Router) {
			r.Get("/latest", priceHandler.LatestPrices)
			r.Get("/history", priceHandler.PriceHistory)

			r.Group(func(r chi.Router) {
				r.Use(authHandler.RequireAuth)
				r.Use(RequireRole("admin"))
				r.Post("/sync", priceHandler.SyncPrices)
			})
		})

		r.Get("/categories", recipeHandler.ListCategories)

		r.Route("/recipes", func(r chi.Router) {
			r.Get("/recommend", recipeHandler.Recommend)
			r.Get("/{id}", recipeHandler.GetDetail)
		})

		r.Route("/favorites", func(r chi.Router) {
			r.Use(authHandler.RequireAuth)
			r.Get("/", favoriteHandler.List)
			r.Post("/{recipe_id}", favoriteHandler.Add)
			r.Patch("/{recipe_id}", favoriteHandler.UpdateServings)
			r.Delete("/{recipe_id}", favoriteHandler.Remove)
		})
	})

	return r
}
