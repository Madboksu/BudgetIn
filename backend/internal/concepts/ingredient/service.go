package ingredient

import (
	"context"
	"errors"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/ingredient/db"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound  = errors.New("bahan pangan tidak ditemukan")
	ErrInvalidID = errors.New("format ID bahan pangan tidak valid")
)

type Ingredient struct {
	ID           string    `json:"id"`
	Name         string    `json:"name"`
	Category     string    `json:"category,omitempty"`
	BaseUnit     string    `json:"base_unit,omitempty"`
	ExternalCode string    `json:"external_code,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type CreateInput struct {
	Name         string
	Category     string
	BaseUnit     string
	ExternalCode string
}

type UpdateInput struct {
	Name         string
	Category     string
	BaseUnit     string
	ExternalCode string
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) Create(ctx context.Context, in CreateInput) (Ingredient, error) {
	row, err := s.q.CreateIngredient(ctx, db.CreateIngredientParams{
		Name:         strings.TrimSpace(in.Name),
		Category:     toText(in.Category),
		BaseUnit:     toText(in.BaseUnit),
		ExternalCode: toText(in.ExternalCode),
	})
	if err != nil {
		return Ingredient{}, err
	}
	return mapIngredient(row), nil
}

func (s *Service) UpsertByExternalCode(ctx context.Context, in CreateInput) (Ingredient, error) {
	row, err := s.q.UpsertIngredientByExternalCode(ctx, db.UpsertIngredientByExternalCodeParams{
		Name:         strings.TrimSpace(in.Name),
		Category:     toText(in.Category),
		BaseUnit:     toText(in.BaseUnit),
		ExternalCode: toText(in.ExternalCode),
	})
	if err != nil {
		return Ingredient{}, err
	}
	return mapIngredient(row), nil
}

func (s *Service) GetByID(ctx context.Context, id string) (Ingredient, error) {
	uid, err := parseUUID(id)
	if err != nil {
		return Ingredient{}, ErrInvalidID
	}
	row, err := s.q.GetIngredientByID(ctx, uid)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Ingredient{}, ErrNotFound
		}
		return Ingredient{}, err
	}
	return mapIngredient(row), nil
}

func (s *Service) GetByExternalCode(ctx context.Context, code string) (Ingredient, error) {
	row, err := s.q.GetIngredientByExternalCode(ctx, toText(code))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Ingredient{}, ErrNotFound
		}
		return Ingredient{}, err
	}
	return mapIngredient(row), nil
}

func (s *Service) List(ctx context.Context, search, category string) ([]Ingredient, error) {
	rows, err := s.q.ListIngredients(ctx, db.ListIngredientsParams{
		Search:   strings.TrimSpace(search),
		Category: strings.TrimSpace(category),
	})
	if err != nil {
		return nil, err
	}
	out := make([]Ingredient, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapIngredient(r))
	}
	return out, nil
}

func (s *Service) Update(ctx context.Context, id string, in UpdateInput) (Ingredient, error) {
	uid, err := parseUUID(id)
	if err != nil {
		return Ingredient{}, ErrInvalidID
	}
	row, err := s.q.UpdateIngredient(ctx, db.UpdateIngredientParams{
		ID:           uid,
		Name:         strings.TrimSpace(in.Name),
		Category:     toText(in.Category),
		BaseUnit:     toText(in.BaseUnit),
		ExternalCode: toText(in.ExternalCode),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Ingredient{}, ErrNotFound
		}
		return Ingredient{}, err
	}
	return mapIngredient(row), nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	uid, err := parseUUID(id)
	if err != nil {
		return ErrInvalidID
	}
	return s.q.DeleteIngredient(ctx, uid)
}

func mapIngredient(r db.Ingredient) Ingredient {
	return Ingredient{
		ID:           uuidToString(r.ID),
		Name:         r.Name,
		Category:     r.Category.String,
		BaseUnit:     r.BaseUnit.String,
		ExternalCode: r.ExternalCode.String,
		CreatedAt:    r.CreatedAt.Time,
		UpdatedAt:    r.UpdatedAt.Time,
	}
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
