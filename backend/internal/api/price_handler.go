package api

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"

	"budgetin/backend/internal/concepts/ingredient"
	"budgetin/backend/internal/concepts/priceobservation"
	"budgetin/backend/internal/concepts/region"
	"budgetin/backend/internal/syncs"
)

type PriceHandler struct {
	regions   *region.Service
	priceSync *syncs.PriceSync
}

func NewPriceHandler(regions *region.Service, priceSync *syncs.PriceSync) *PriceHandler {
	return &PriceHandler{
		regions:   regions,
		priceSync: priceSync,
	}
}

func (h *PriceHandler) ListRegions(w http.ResponseWriter, r *http.Request) {
	level := r.URL.Query().Get("level")
	search := r.URL.Query().Get("search")
	province := strings.TrimSpace(r.URL.Query().Get("province"))
	if province == "" {
		province = syncs.DefaultTargetProvince
	}

	items, err := h.priceSync.ListRegions(r.Context(), level, search, province)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil daftar wilayah"})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=120, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, map[string]any{
		"sumber":   syncs.DefaultSourceName,
		"province": province,
		"total":    len(items),
		"data":     items,
	})
}

func (h *PriceHandler) LatestPrices(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	resp, err := h.priceSync.ListLatestPrices(r.Context(), syncs.LatestPriceFilter{
		RegionID:     q.Get("region_id"),
		RegionSearch: q.Get("region"),
		IngredientID: q.Get("ingredient_id"),
		Search:       q.Get("search"),
		Category:     q.Get("category"),
	})
	if err != nil {
		if errors.Is(err, priceobservation.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil data harga pangan"})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=60, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, resp)
}

func (h *PriceHandler) PriceHistory(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	ingredientID := q.Get("ingredient_id")
	regionID := q.Get("region_id")
	if ingredientID == "" || regionID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter ingredient_id dan region_id wajib diisi"})
		return
	}

	days := 30
	if rawDays := q.Get("days"); rawDays != "" {
		parsed, err := strconv.Atoi(rawDays)
		if err != nil || parsed < 1 || parsed > 90 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "parameter days harus berupa angka antara 1 sampai 90"})
			return
		}
		days = parsed
	}

	resp, err := h.priceSync.GetPriceHistory(r.Context(), ingredientID, regionID, days)
	if err != nil {
		if errors.Is(err, ingredient.ErrInvalidID) || errors.Is(err, region.ErrInvalidID) || errors.Is(err, priceobservation.ErrInvalidID) {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		if errors.Is(err, ingredient.ErrNotFound) || errors.Is(err, region.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil riwayat harga pangan"})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=60, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, resp)
}

type syncPricesRequest struct {
	Province string `json:"province"`
}

func (h *PriceHandler) SyncPrices(w http.ResponseWriter, r *http.Request) {
	var req syncPricesRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON tidak valid"})
		return
	}

	province := req.Province
	if province == "" {
		province = syncs.DefaultTargetProvince
	}

	summary, err := h.priceSync.SyncProvinceSnapshot(r.Context(), province)
	if err != nil {
		writeJSON(w, http.StatusBadGateway, map[string]string{"error": "gagal sinkronisasi dari price engine: " + err.Error()})
		return
	}

	w.Header().Set("Cache-Control", "public, max-age=120, stale-while-revalidate=300")
	writeJSON(w, http.StatusOK, map[string]any{
		"message": "sinkronisasi harga pangan berhasil",
		"summary": summary,
	})
}
