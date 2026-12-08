package priceobservation

import (
	"context"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/priceobservation/db"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrInvalidID = errors.New("format UUID tidak valid")

type Observation struct {
	ID               string    `json:"id"`
	IngredientID     string    `json:"ingredient_id"`
	RegionID         string    `json:"region_id"`
	SourceID         string    `json:"source_id"`
	ExternalRecordID string    `json:"external_record_id,omitempty"`
	Price            float64   `json:"price"`
	PriceQuantity    float64   `json:"price_quantity"`
	PriceUnit        string    `json:"price_unit"`
	ObservedAt       time.Time `json:"observed_at"`
	FetchedAt        time.Time `json:"fetched_at"`
}

type UpsertInput struct {
	IngredientID     string
	RegionID         string
	SourceID         string
	ExternalRecordID string
	Price            float64
	PriceQuantity    float64
	PriceUnit        string
	ObservedAt       time.Time
}

type LatestTimestamps struct {
	LatestObservedAt *time.Time `json:"latest_observed_at,omitempty"`
	LatestFetchedAt  *time.Time `json:"latest_fetched_at,omitempty"`
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) Upsert(ctx context.Context, in UpsertInput) (Observation, error) {
	ingID, err := parseUUID(in.IngredientID)
	if err != nil {
		return Observation{}, fmt.Errorf("ingredient_id: %w", ErrInvalidID)
	}
	regID, err := parseUUID(in.RegionID)
	if err != nil {
		return Observation{}, fmt.Errorf("region_id: %w", ErrInvalidID)
	}
	srcID, err := parseUUID(in.SourceID)
	if err != nil {
		return Observation{}, fmt.Errorf("source_id: %w", ErrInvalidID)
	}

	priceNum, err := floatToNumeric(in.Price, 2)
	if err != nil {
		return Observation{}, fmt.Errorf("price: %w", err)
	}
	qty := in.PriceQuantity
	if qty <= 0 {
		qty = 1
	}
	qtyNum, err := floatToNumeric(qty, 3)
	if err != nil {
		return Observation{}, fmt.Errorf("price_quantity: %w", err)
	}

	unit := strings.TrimSpace(in.PriceUnit)
	if unit == "" {
		unit = "kg"
	}

	row, err := s.q.UpsertPriceObservation(ctx, db.UpsertPriceObservationParams{
		IngredientID:     ingID,
		RegionID:         regID,
		SourceID:         srcID,
		ExternalRecordID: toText(in.ExternalRecordID),
		Price:            priceNum,
		PriceQuantity:    qtyNum,
		PriceUnit:        unit,
		ObservedAt:       pgtype.Timestamp{Time: in.ObservedAt.UTC(), Valid: true},
	})
	if err != nil {
		return Observation{}, err
	}
	return mapObservation(row), nil
}

func (s *Service) ListLatest(ctx context.Context, regionID, ingredientID string) ([]Observation, error) {
	var regUUID, ingUUID pgtype.UUID
	if strings.TrimSpace(regionID) != "" {
		u, err := parseUUID(regionID)
		if err != nil {
			return nil, fmt.Errorf("region_id: %w", ErrInvalidID)
		}
		regUUID = u
	}
	if strings.TrimSpace(ingredientID) != "" {
		u, err := parseUUID(ingredientID)
		if err != nil {
			return nil, fmt.Errorf("ingredient_id: %w", ErrInvalidID)
		}
		ingUUID = u
	}

	rows, err := s.q.ListLatestPrices(ctx, db.ListLatestPricesParams{
		RegionID:     regUUID,
		IngredientID: ingUUID,
	})
	if err != nil {
		return nil, err
	}

	out := make([]Observation, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapObservation(r))
	}
	return out, nil
}

func (s *Service) ListHistory(ctx context.Context, ingredientID, regionID string, since time.Time) ([]Observation, error) {
	ingUUID, err := parseUUID(ingredientID)
	if err != nil {
		return nil, fmt.Errorf("ingredient_id: %w", ErrInvalidID)
	}
	regUUID, err := parseUUID(regionID)
	if err != nil {
		return nil, fmt.Errorf("region_id: %w", ErrInvalidID)
	}

	rows, err := s.q.ListPriceHistory(ctx, db.ListPriceHistoryParams{
		IngredientID: ingUUID,
		RegionID:     regUUID,
		ObservedAt:   pgtype.Timestamp{Time: since.UTC(), Valid: true},
	})
	if err != nil {
		return nil, err
	}

	out := make([]Observation, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapObservation(r))
	}
	return out, nil
}

func (s *Service) GetLatestTimestamps(ctx context.Context) (LatestTimestamps, error) {
	row, err := s.q.GetLatestObservationTimestamps(ctx)
	if err != nil {
		return LatestTimestamps{}, err
	}
	var out LatestTimestamps
	if row.LatestObservedAt.Valid {
		t := row.LatestObservedAt.Time
		out.LatestObservedAt = &t
	}
	if row.LatestFetchedAt.Valid {
		t := row.LatestFetchedAt.Time
		out.LatestFetchedAt = &t
	}
	return out, nil
}

func mapObservation(r db.PriceObservation) Observation {
	return Observation{
		ID:               uuidToString(r.ID),
		IngredientID:     uuidToString(r.IngredientID),
		RegionID:         uuidToString(r.RegionID),
		SourceID:         uuidToString(r.SourceID),
		ExternalRecordID: r.ExternalRecordID.String,
		Price:            numericToFloat(r.Price),
		PriceQuantity:    numericToFloat(r.PriceQuantity),
		PriceUnit:        r.PriceUnit,
		ObservedAt:       r.ObservedAt.Time,
		FetchedAt:        r.FetchedAt.Time,
	}
}

func floatToNumeric(v float64, decimals int) (pgtype.Numeric, error) {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return pgtype.Numeric{}, errors.New("nilai numerik tidak valid")
	}
	var n pgtype.Numeric
	formatted := fmt.Sprintf("%.*f", decimals, v)
	if err := n.Scan(formatted); err != nil {
		return pgtype.Numeric{}, err
	}
	return n, nil
}

func numericToFloat(n pgtype.Numeric) float64 {
	if !n.Valid {
		return 0
	}
	f, err := n.Float64Value()
	if err != nil || !f.Valid {
		return 0
	}
	return f.Float64
}

func toText(s string) pgtype.Text {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: trimmed, Valid: true}
}

func parseUUID(s string) (pgtype.UUID, error) {
	var u pgtype.UUID
	if err := u.Scan(strings.TrimSpace(s)); err != nil {
		return pgtype.UUID{}, err
	}
	return u, nil
}

func uuidToString(u pgtype.UUID) string {
	val, err := u.Value()
	if err != nil || val == nil {
		return ""
	}
	return val.(string)
}
