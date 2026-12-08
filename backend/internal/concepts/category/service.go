package category

import (
	"context"
	"errors"
	"strings"

	"budgetin/backend/internal/concepts/category/db"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrInvalidID = errors.New("format UUID tidak valid")

type Category struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
}

type RecipeCategoryMapping struct {
	RecipeID   string `json:"recipe_id"`
	CategoryID string `json:"category_id"`
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) Upsert(ctx context.Context, name, description string) (Category, error) {
	row, err := s.q.UpsertCategory(ctx, db.UpsertCategoryParams{
		Name:        strings.TrimSpace(name),
		Description: toText(description),
	})
	if err != nil {
		return Category{}, err
	}
	return Category{
		ID:          uuidToString(row.ID),
		Name:        row.Name,
		Description: row.Description.String,
	}, nil
}

func (s *Service) List(ctx context.Context) ([]Category, error) {
	rows, err := s.q.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Category, 0, len(rows))
	for _, r := range rows {
		out = append(out, Category{
			ID:          uuidToString(r.ID),
			Name:        r.Name,
			Description: r.Description.String,
		})
	}
	return out, nil
}

func (s *Service) AssignToRecipe(ctx context.Context, recipeID, categoryID string) error {
	recUID, err := parseUUID(recipeID)
	if err != nil {
		return ErrInvalidID
	}
	catUID, err := parseUUID(categoryID)
	if err != nil {
		return ErrInvalidID
	}
	return s.q.AssignRecipeCategory(ctx, db.AssignRecipeCategoryParams{
		RecipeID:   recUID,
		CategoryID: catUID,
	})
}

func (s *Service) ListAllMappings(ctx context.Context) ([]RecipeCategoryMapping, error) {
	rows, err := s.q.ListAllRecipeCategoryMappings(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]RecipeCategoryMapping, 0, len(rows))
	for _, r := range rows {
		out = append(out, RecipeCategoryMapping{
			RecipeID:   uuidToString(r.RecipeID),
			CategoryID: uuidToString(r.CategoryID),
		})
	}
	return out, nil
}

func (s *Service) ListCategoryIDsForRecipe(ctx context.Context, recipeID string) ([]string, error) {
	uid, err := parseUUID(recipeID)
	if err != nil {
		return nil, ErrInvalidID
	}
	rows, err := s.q.ListCategoryIDsByRecipeID(ctx, uid)
	if err != nil {
		return nil, err
	}
	out := make([]string, 0, len(rows))
	for _, id := range rows {
		out = append(out, uuidToString(id))
	}
	return out, nil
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
