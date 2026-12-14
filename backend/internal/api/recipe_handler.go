package api

import (
	"errors"
	"net/http"
	"strconv"

	"budgetin/backend/internal/concepts/category"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"

	"github.com/go-chi/chi/v5"
)

type RecipeHandler struct {
	categories   *category.Service
	recipeBudget *syncs.RecipeBudgetSync
}

func NewRecipeHandler(categories *category.Service, recipeBudget *syncs.RecipeBudgetSync) *RecipeHandler {
	return &RecipeHandler{
		categories:   categories,
		recipeBudget: recipeBudget,
	}
}

func (h *RecipeHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	items, err := h.categories.List(r.Context())
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil daftar kategori resep"})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=120, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, map[string]any{
		"total": len(items),
		"data":  items,
	})
}

func (h *RecipeHandler) Recommend(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()

	var budget float64
	if raw := q.Get("budget"); raw != "" {
		v, err := strconv.ParseFloat(raw, 64)
		if err != nil || v < 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter budget harus berupa angka >= 0"})
			return
		}
		budget = v
	}

	servings := 2
	if raw := q.Get("servings"); raw != "" {
		v, err := strconv.Atoi(raw)
		if err != nil || v < 1 || v > 50 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter servings harus berupa angka antara 1 sampai 50"})
			return
		}
		servings = v
	}

	limit := 50
	if raw := q.Get("limit"); raw != "" {
		v, err := strconv.Atoi(raw)
		if err != nil || v < 1 || v > 200 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter limit harus berupa angka antara 1 sampai 200"})
			return
		}
		limit = v
	}

	resp, err := h.recipeBudget.RecommendRecipes(r.Context(), syncs.RecommendFilter{
		Budget:       budget,
		Servings:     servings,
		RegionID:     q.Get("region_id"),
		RegionSearch: q.Get("region"),
		Search:       q.Get("search"),
		Category:     q.Get("category"),
		SortBy:       q.Get("sort"),
		Limit:        limit,
	})
	if err != nil {
		if errors.Is(err, region.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, region.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghitung rekomendasi resep"})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=60, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, resp)
}

func (h *RecipeHandler) GetDetail(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	q := r.URL.Query()

	servings := 2
	if raw := q.Get("servings"); raw != "" {
		v, err := strconv.Atoi(raw)
		if err != nil || v < 1 || v > 50 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter servings harus berupa angka antara 1 sampai 50"})
			return
		}
		servings = v
	}

	resp, err := h.recipeBudget.GetRecipeDetail(r.Context(), id, servings, q.Get("region_id"), q.Get("region"))
	if err != nil {
		if errors.Is(err, recipe.ErrInvalidID) || errors.Is(err, region.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, recipe.ErrNotFound) || errors.Is(err, region.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil detail resep"})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=60, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, resp)
}
