package favorite

import (
	"context"
	"errors"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/favorite/db"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrInvalidID = errors.New("format UUID tidak valid")
	ErrNotFound  = errors.New("resep tersimpan tidak ditemukan")
)

type Favorite struct {
	UserID        string    `json:"user_id"`
	RecipeID      string    `json:"recipe_id"`
	SavedServings int32     `json:"saved_servings"`
	CreatedAt     time.Time `json:"created_at"`
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func normalizeServings(servings int32) int32 {
	if servings < 1 {
		return 2
	}
	if servings > 50 {
		return 50
	}
	return servings
}

func (s *Service) Add(ctx context.Context, userID, recipeID string, servings int32) (Favorite, error) {
	uUID, err := parseUUID(userID)
	if err != nil {
		return Favorite{}, ErrInvalidID
	}
	rUID, err := parseUUID(recipeID)
	if err != nil {
		return Favorite{}, ErrInvalidID
	}

	row, err := s.q.AddFavorite(ctx, db.AddFavoriteParams{
		UserID:        uUID,
		RecipeID:      rUID,
		SavedServings: normalizeServings(servings),
	})
	if err != nil {
		return Favorite{}, err
	}
	return Favorite{
		UserID:        uuidToString(row.UserID),
		RecipeID:      uuidToString(row.RecipeID),
		SavedServings: normalizeServings(row.SavedServings),
		CreatedAt:     row.CreatedAt.Time,
	}, nil
}

func (s *Service) UpdateServings(ctx context.Context, userID, recipeID string, servings int32) (Favorite, error) {
	uUID, err := parseUUID(userID)
	if err != nil {
		return Favorite{}, ErrInvalidID
	}
	rUID, err := parseUUID(recipeID)
	if err != nil {
		return Favorite{}, ErrInvalidID
	}

	row, err := s.q.UpdateFavoriteServings(ctx, db.UpdateFavoriteServingsParams{
		UserID:        uUID,
		RecipeID:      rUID,
		SavedServings: normalizeServings(servings),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Favorite{}, ErrNotFound
		}
		return Favorite{}, err
	}
	return Favorite{
		UserID:        uuidToString(row.UserID),
		RecipeID:      uuidToString(row.RecipeID),
		SavedServings: normalizeServings(row.SavedServings),
		CreatedAt:     row.CreatedAt.Time,
	}, nil
}

func (s *Service) Remove(ctx context.Context, userID, recipeID string) error {
	uUID, err := parseUUID(userID)
	if err != nil {
		return ErrInvalidID
	}
	rUID, err := parseUUID(recipeID)
	if err != nil {
		return ErrInvalidID
	}
	return s.q.RemoveFavorite(ctx, db.RemoveFavoriteParams{
		UserID:   uUID,
		RecipeID: rUID,
	})
}

func (s *Service) ListByUser(ctx context.Context, userID string) ([]Favorite, error) {
	uUID, err := parseUUID(userID)
	if err != nil {
		return nil, ErrInvalidID
	}
	rows, err := s.q.ListFavoritesByUser(ctx, uUID)
	if err != nil {
		return nil, err
	}
	out := make([]Favorite, 0, len(rows))
	for _, r := range rows {
		out = append(out, Favorite{
			UserID:        uuidToString(r.UserID),
			RecipeID:      uuidToString(r.RecipeID),
			SavedServings: normalizeServings(r.SavedServings),
			CreatedAt:     r.CreatedAt.Time,
		})
	}
	return out, nil
}

func (s *Service) IsFavorite(ctx context.Context, userID, recipeID string) (bool, error) {
	uUID, err := parseUUID(userID)
	if err != nil {
		return false, ErrInvalidID
	}
	rUID, err := parseUUID(recipeID)
	if err != nil {
		return false, ErrInvalidID
	}
	return s.q.IsFavorite(ctx, db.IsFavoriteParams{
		UserID:   uUID,
		RecipeID: rUID,
	})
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
