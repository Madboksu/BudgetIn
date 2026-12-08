package datasource

import (
	"context"
	"errors"
	"strings"
	"time"

	"budgetin/backend/internal/concepts/datasource/db"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("sumber data tidak ditemukan")

type DataSource struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	SourceType  string    `json:"source_type,omitempty"`
	Description string    `json:"description,omitempty"`
	SourceURL   string    `json:"source_url,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
}

type UpsertInput struct {
	Name        string
	SourceType  string
	Description string
	SourceURL   string
}

type Service struct {
	q *db.Queries
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{q: db.New(pool)}
}

func (s *Service) Upsert(ctx context.Context, in UpsertInput) (DataSource, error) {
	row, err := s.q.UpsertDataSource(ctx, db.UpsertDataSourceParams{
		Name:        strings.TrimSpace(in.Name),
		SourceType:  toText(in.SourceType),
		Description: toText(in.Description),
		SourceUrl:   toText(in.SourceURL),
	})
	if err != nil {
		return DataSource{}, err
	}
	return mapDataSource(row), nil
}

func (s *Service) GetByName(ctx context.Context, name string) (DataSource, error) {
	row, err := s.q.GetDataSourceByName(ctx, strings.TrimSpace(name))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return DataSource{}, ErrNotFound
		}
		return DataSource{}, err
	}
	return mapDataSource(row), nil
}

func (s *Service) List(ctx context.Context) ([]DataSource, error) {
	rows, err := s.q.ListDataSources(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]DataSource, 0, len(rows))
	for _, r := range rows {
		out = append(out, mapDataSource(r))
	}
	return out, nil
}

func mapDataSource(r db.DataSource) DataSource {
	return DataSource{
		ID:          uuidToString(r.ID),
		Name:        r.Name,
		SourceType:  r.SourceType.String,
		Description: r.Description.String,
		SourceURL:   r.SourceUrl.String,
		CreatedAt:   r.CreatedAt.Time,
	}
}

func toText(s string) pgtype.Text {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: trimmed, Valid: true}
}

func uuidToString(u pgtype.UUID) string {
	val, err := u.Value()
	if err != nil || val == nil {
		return ""
	}
	return val.(string)
}
