package api

import (
	"errors"
	"net/http"
	"strconv"

	"budgetin/backend/internal/auth"
	"budgetin/backend/internal/concepts/favorite"
	"budgetin/backend/internal/concepts/recipe"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"

	"github.com/go-chi/chi/v5"
)

type FavoriteHandler struct {
	svc *syncs.FavoriteSync
}

func NewFavoriteHandler(svc *syncs.FavoriteSync) *FavoriteHandler {
	return &FavoriteHandler{svc: svc}
}

func (h *FavoriteHandler) List(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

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

	items, err := h.svc.ListUserFavorites(r.Context(), claims.UserID, servings, q.Get("region_id"), q.Get("region"))
	if err != nil {
		if errors.Is(err, region.ErrInvalidID) || errors.Is(err, favorite.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, region.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil daftar resep favorit"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"total": len(items),
		"data":  items,
	})
}

func (h *FavoriteHandler) Add(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	recipeID := chi.URLParam(r, "recipe_id")
	fav, err := h.svc.AddFavorite(r.Context(), claims.UserID, recipeID)
	if err != nil {
		if errors.Is(err, recipe.ErrInvalidID) || errors.Is(err, favorite.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, recipe.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menambahkan resep ke favorit"})
		return
	}

	writeJSON(w, http.StatusCreated, fav)
}

func (h *FavoriteHandler) Remove(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	recipeID := chi.URLParam(r, "recipe_id")
	if err := h.svc.RemoveFavorite(r.Context(), claims.UserID, recipeID); err != nil {
		if errors.Is(err, favorite.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus resep dari favorit"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"message": "resep dihapus dari favorit"})
}
