package api

import (
	"encoding/json"
	"errors"
	"io"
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

type favoriteServingsRequest struct {
	Servings int `json:"servings"`
}

func (h *FavoriteHandler) List(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	q := r.URL.Query()
	// 0 berarti gunakan saved_servings milik masing-masing resep
	servings := 0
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

	servings := 2
	if r.Body != nil {
		var req favoriteServingsRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON tidak valid"})
			return
		}
		if req.Servings != 0 {
			if req.Servings < 1 || req.Servings > 50 {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": "servings harus berupa angka antara 1 sampai 50"})
				return
			}
			servings = req.Servings
		}
	}

	recipeID := chi.URLParam(r, "recipe_id")
	fav, err := h.svc.AddFavorite(r.Context(), claims.UserID, recipeID, int32(servings))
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

func (h *FavoriteHandler) UpdateServings(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(userClaimsKey).(*auth.Claims)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req favoriteServingsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON tidak valid"})
		return
	}
	if req.Servings < 1 || req.Servings > 50 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "servings harus berupa angka antara 1 sampai 50"})
		return
	}

	q := r.URL.Query()
	recipeID := chi.URLParam(r, "recipe_id")
	item, err := h.svc.UpdateFavoriteServings(
		r.Context(),
		claims.UserID,
		recipeID,
		int32(req.Servings),
		q.Get("region_id"),
		q.Get("region"),
	)
	if err != nil {
		if errors.Is(err, favorite.ErrInvalidID) || errors.Is(err, region.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, favorite.ErrNotFound) || errors.Is(err, recipe.ErrNotFound) || errors.Is(err, region.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui porsi resep tersimpan"})
		return
	}

	writeJSON(w, http.StatusOK, item)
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
