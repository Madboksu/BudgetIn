package recipe

import (
	"context"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/recipe/db"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound  = errors.New("resep tidak ditemukan")
	ErrInvalidID = errors.New("format ID resep tidak valid")
)

type Recipe struct {
	ID               string    `json:"id"`
	ExternalRecipeID string    `json:"external_recipe_id,omitempty"`
	Name             string    `json:"name"`
	Description      string    `json:"description,omitempty"`
	Steps            string    `json:"steps,omitempty"`
	MealType         string    `json:"meal_type,omitempty"`
	BaseServings     int32     `json:"base_servings"`
	CookTimeMinutes  int32     `json:"cook_time_minutes"`
	ImageURL         string    `json:"image_url,omitempty"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

type RecipeIngredient struct {
	ID                string  `json:"id"`
	RecipeID          string  `json:"recipe_id"`
	IngredientID      string  `json:"ingredient_id,omitempty"`
	RawIngredientName string  `json:"raw_ingredient_name"`
	Quantity          float64 `json:"quantity"`
	Unit              string  `json:"unit"`
	MatchStatus       string  `json:"match_status,omitempty"`
}

type UpsertRecipeInput struct {
	ExternalRecipeID string
	Name             string
	Description      string
	Steps            string
	MealType         string
	BaseServings     int32
	CookTimeMinutes  int32
	ImageURL         string
}

type RecipeIngredientInput struct {
	IngredientID      string
	RawIngredientName string
	Quantity          float64
	Unit              string
	MatchStatus       string
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) UpsertByExternalID(ctx context.Context, in UpsertRecipeInput) (Recipe, error) {
	servings := in.BaseServings
	if servings <= 0 {
		servings = 2
	}
	cookTime := in.CookTimeMinutes
	if cookTime <= 0 {
		cookTime = 30
	}

	row, err := s.q.UpsertRecipeByExternalID(ctx, db.UpsertRecipeByExternalIDParams{
		ExternalRecipeID: toText(in.ExternalRecipeID),
		Name:             strings.TrimSpace(in.Name),
		Description:      toText(in.Description),
		MealType:         toText(in.MealType),
		BaseServings:     servings,
		ImageUrl:         toText(in.ImageURL),
		CookTimeMinutes:  cookTime,
		Steps:            toText(in.Steps),
	})
	if err != nil {
		return Recipe{}, err
	}
	return mapRecipe(row), nil
}

func (s *Service) ReplaceIngredients(ctx context.Context, recipeID string, items []RecipeIngredientInput) error {
	recUID, err := parseUUID(recipeID)
	if err != nil {
		return ErrInvalidID
	}
	if err := s.q.DeleteRecipeIngredientsByRecipeID(ctx, recUID); err != nil {
		return err
	}
	for _, it := range items {
		var ingUID pgtype.UUID
		if strings.TrimSpace(it.IngredientID) != "" {
			u, err := parseUUID(it.IngredientID)
			if err != nil {
				return fmt.Errorf("ingredient_id: %w", ErrInvalidID)
			}
			ingUID = u
		}
		qtyNum, err := floatToNumeric(it.Quantity, 3)
		if err != nil {
			return fmt.Errorf("quantity: %w", err)
		}
		unit := strings.TrimSpace(it.Unit)
		if unit == "" {
			unit = "secukupnya"
		}
		if _, err := s.q.InsertRecipeIngredient(ctx, db.InsertRecipeIngredientParams{
			RecipeID:          recUID,
			IngredientID:      ingUID,
			RawIngredientName: toText(it.RawIngredientName),
			Quantity:          qtyNum,
			Unit:              unit,
			MatchStatus:       toText(it.MatchStatus),
		}); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) GetByID(ctx context.Context, id string) (Recipe, error) {
	uid, err := parseUUID(id)
	if err != nil {
		return Recipe{}, ErrInvalidID
	}
	row, err := s.q.GetRecipeByID(ctx, uid)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Recipe{}, ErrNotFound
		}
		return Recipe{}, err
	}
	return mapRecipe(row), nil
}

func (s *Service) List(ctx context.Context, search, mealType string) ([]Recipe, error) {
	rows, err := s.q.ListRecipes(ctx, db.ListRecipesParams{
		Search:   strings.TrimSpace(search),
		MealType: strings.TrimSpace(mealType),
	})
	if err != nil {
		return nil, err
	}
	out := make([]Recipe, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapRecipe(r))
	}
	return out, nil
}

func (s *Service) ListIngredients(ctx context.Context, recipeID string) ([]RecipeIngredient, error) {
	uid, err := parseUUID(recipeID)
	if err != nil {
		return nil, ErrInvalidID
	}
	rows, err := s.q.ListRecipeIngredientsByRecipeID(ctx, uid)
	if err != nil {
		return nil, err
	}
	out := make([]RecipeIngredient, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapRecipeIngredient(r))
	}
	return out, nil
}

func (s *Service) ListAllIngredients(ctx context.Context) ([]RecipeIngredient, error) {
	rows, err := s.q.ListAllRecipeIngredients(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]RecipeIngredient, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapRecipeIngredient(r))
	}
	return out, nil
}

func mapRecipe(r db.Recipe) Recipe {
	return Recipe{
		ID:               uuidToString(r.ID),
		ExternalRecipeID: r.ExternalRecipeID.String,
		Name:             r.Name,
		Description:      r.Description.String,
		Steps:            r.Steps.String,
		MealType:         r.MealType.String,
		BaseServings:     r.BaseServings,
		CookTimeMinutes:  r.CookTimeMinutes,
		ImageURL:         r.ImageUrl.String,
		CreatedAt:        r.CreatedAt.Time,
		UpdatedAt:        r.UpdatedAt.Time,
	}
}

func mapRecipeIngredient(r db.RecipeIngredient) RecipeIngredient {
	return RecipeIngredient{
		ID:                uuidToString(r.ID),
		RecipeID:          uuidToString(r.RecipeID),
		IngredientID:      uuidToString(r.IngredientID),
		RawIngredientName: r.RawIngredientName.String,
		Quantity:          numericToFloat(r.Quantity),
		Unit:              r.Unit,
		MatchStatus:       r.MatchStatus.String,
	}
}

func floatToNumeric(v float64, decimals int) (pgtype.Numeric, error) {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return pgtype.Numeric{}, errors.New("nilai numerik tidak valid")
	}
	var n pgtype.Numeric
	if err := n.Scan(fmt.Sprintf("%.*f", decimals, v)); err != nil {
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
