package region

import (
	"context"
	"errors"
	"strings"

	"budgetin/backend/internal/concepts/region/db"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound  = errors.New("wilayah tidak ditemukan")
	ErrInvalidID = errors.New("format ID wilayah tidak valid")
)

type Region struct {
	ID             string `json:"id"`
	ParentRegionID string `json:"parent_region_id,omitempty"`
	Name           string `json:"name"`
	RegionLevel    string `json:"region_level"`
	ExternalCode   string `json:"external_code,omitempty"`
}

type UpsertInput struct {
	ParentRegionID string
	Name           string
	RegionLevel    string
	ExternalCode   string
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) Upsert(ctx context.Context, in UpsertInput) (Region, error) {
	var parentID pgtype.UUID
	if strings.TrimSpace(in.ParentRegionID) != "" {
		uid, err := parseUUID(in.ParentRegionID)
		if err != nil {
			return Region{}, ErrInvalidID
		}
		parentID = uid
	}

	row, err := s.q.UpsertRegion(ctx, db.UpsertRegionParams{
		ParentRegionID: parentID,
		Name:           strings.TrimSpace(in.Name),
		RegionLevel:    toText(in.RegionLevel),
		ExternalCode:   toText(in.ExternalCode),
	})
	if err != nil {
		return Region{}, err
	}
	return mapRegion(row), nil
}

func (s *Service) GetByID(ctx context.Context, id string) (Region, error) {
	uid, err := parseUUID(id)
	if err != nil {
		return Region{}, ErrInvalidID
	}
	row, err := s.q.GetRegionByID(ctx, uid)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Region{}, ErrNotFound
		}
		return Region{}, err
	}
	return mapRegion(row), nil
}

func (s *Service) GetByLevelAndName(ctx context.Context, level, name string) (Region, error) {
	row, err := s.q.GetRegionByLevelAndName(ctx, db.GetRegionByLevelAndNameParams{
		RegionLevel: toText(level),
		Name:        strings.TrimSpace(name),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Region{}, ErrNotFound
		}
		return Region{}, err
	}
	return mapRegion(row), nil
}

func (s *Service) List(ctx context.Context, level, search string) ([]Region, error) {
	rows, err := s.q.ListRegions(ctx, db.ListRegionsParams{
		RegionLevel: strings.TrimSpace(level),
		Search:      strings.TrimSpace(search),
	})
	if err != nil {
		return nil, err
	}
	out := make([]Region, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapRegion(r))
	}
	return out, nil
}

func mapRegion(r db.Region) Region {
	return Region{
		ID:             uuidToString(r.ID),
		ParentRegionID: uuidToString(r.ParentRegionID),
		Name:           r.Name,
		RegionLevel:    r.RegionLevel.String,
		ExternalCode:   r.ExternalCode.String,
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
