package api

import (
	"encoding/json"
	"errors"
	"net/http"

	"budgetin/backend/internal/concepts/ingredient"

	"github.com/go-chi/chi/v5"
	"github.com/go-playground/validator/v10"
)

type IngredientHandler struct {
	svc      *ingredient.Service
	validate *validator.Validate
}

func NewIngredientHandler(svc *ingredient.Service) *IngredientHandler {
	return &IngredientHandler{
		svc:      svc,
		validate: validator.New(),
	}
}

type ingredientRequest struct {
	Name         string `json:"name" validate:"required,min=1,max=150"`
	Category     string `json:"category" validate:"omitempty,max=100"`
	BaseUnit     string `json:"base_unit" validate:"omitempty,max=30"`
	ExternalCode string `json:"external_code" validate:"omitempty,max=50"`
}

func (h *IngredientHandler) List(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("search")
	category := r.URL.Query().Get("category")

	items, err := h.svc.List(r.Context(), search, category)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil daftar bahan pangan"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"total": len(items),
		"data":  items,
	})
}

func (h *IngredientHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	item, err := h.svc.GetByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, ingredient.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, ingredient.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil detail bahan pangan"})
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (h *IngredientHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req ingredientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON tidak valid"})
		return
	}
	if err := h.validate.Struct(req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	item, err := h.svc.Create(r.Context(), ingredient.CreateInput{
		Name:         req.Name,
		Category:     req.Category,
		BaseUnit:     req.BaseUnit,
		ExternalCode: req.ExternalCode,
	})
	if err != nil {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "gagal menambahkan bahan pangan (pastikan external_code unik)"})
		return
	}

	writeJSON(w, http.StatusCreated, item)
}

func (h *IngredientHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var req ingredientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON tidak valid"})
		return
	}
	if err := h.validate.Struct(req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	item, err := h.svc.Update(r.Context(), id, ingredient.UpdateInput{
		Name:         req.Name,
		Category:     req.Category,
		BaseUnit:     req.BaseUnit,
		ExternalCode: req.ExternalCode,
	})
	if err != nil {
		if errors.Is(err, ingredient.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, ingredient.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui bahan pangan"})
		return
	}

	writeJSON(w, http.StatusOK, item)
}

func (h *IngredientHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.Delete(r.Context(), id); err != nil {
		if errors.Is(err, ingredient.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus bahan pangan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "bahan pangan berhasil dihapus"})
}
