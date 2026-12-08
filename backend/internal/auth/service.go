package auth

import (
	"context"
	"errors"
	"os"
	"strings"
	"time"

	"budgetin/backend/internal/auth/db"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidCredentials = errors.New("email atau password salah")
	ErrInvalidToken       = errors.New("token sesi tidak valid")
	ErrEmailAlreadyExists = errors.New("email sudah terdaftar")
	ErrUserNotFound       = errors.New("pengguna tidak ditemukan")
)

type UserProfile struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

type Claims struct {
	UserID string `json:"user_id"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

type Service struct {
	q         *db.Queries
	jwtSecret []byte
}

func NewService(pool *pgxpool.Pool) *Service {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "dev-secret-key-change-in-production"
	}
	return &Service{
		q:         db.New(pool),
		jwtSecret: []byte(secret),
	}
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func (s *Service) Register(ctx context.Context, name, email, password string) (string, UserProfile, error) {
	cleanedName := strings.TrimSpace(name)
	cleanedEmail := normalizeEmail(email)

	hashed, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", UserProfile{}, err
	}

	created, err := s.q.CreateUser(ctx, db.CreateUserParams{
		Name:         cleanedName,
		Email:        cleanedEmail,
		PasswordHash: string(hashed),
		Role:         "user",
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return "", UserProfile{}, ErrEmailAlreadyExists
		}
		return "", UserProfile{}, err
	}

	profile := UserProfile{
		ID:    uuidToString(created.ID),
		Name:  created.Name,
		Email: created.Email,
		Role:  created.Role,
	}

	token, err := s.signToken(profile.ID, profile.Role, 24*time.Hour)
	if err != nil {
		return "", UserProfile{}, err
	}

	return token, profile, nil
}

func (s *Service) Login(ctx context.Context, email, password string, ttl time.Duration) (string, UserProfile, error) {
	cleanedEmail := normalizeEmail(email)

	user, err := s.q.GetUserByEmail(ctx, cleanedEmail)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", UserProfile{}, ErrInvalidCredentials
		}
		return "", UserProfile{}, err
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		return "", UserProfile{}, ErrInvalidCredentials
	}

	profile := UserProfile{
		ID:    uuidToString(user.ID),
		Name:  user.Name,
		Email: user.Email,
		Role:  user.Role,
	}

	token, err := s.signToken(profile.ID, profile.Role, ttl)
	if err != nil {
		return "", UserProfile{}, err
	}

	return token, profile, nil
}

func (s *Service) GetUserByID(ctx context.Context, userID string) (UserProfile, error) {
	var pgID pgtype.UUID
	if err := pgID.Scan(userID); err != nil {
		return UserProfile{}, ErrUserNotFound
	}

	row, err := s.q.GetUserByID(ctx, pgID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return UserProfile{}, ErrUserNotFound
		}
		return UserProfile{}, err
	}

	return UserProfile{
		ID:    uuidToString(row.ID),
		Name:  row.Name,
		Email: row.Email,
		Role:  row.Role,
	}, nil
}

func (s *Service) VerifyToken(tokenStr string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(
		tokenStr,
		&Claims{},
		func(t *jwt.Token) (any, error) {
			return s.jwtSecret, nil
		},
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
	)
	if err != nil || !token.Valid {
		return nil, ErrInvalidToken
	}

	claims, ok := token.Claims.(*Claims)
	if !ok {
		return nil, ErrInvalidToken
	}

	return claims, nil
}

func (s *Service) signToken(userID, role string, ttl time.Duration) (string, error) {
	if ttl <= 0 {
		ttl = 24 * time.Hour
	}

	now := time.Now()
	claims := Claims{
		UserID: userID,
		Role:   role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(now.Add(ttl)),
			IssuedAt:  jwt.NewNumericDate(now),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(s.jwtSecret)
}

func uuidToString(id pgtype.UUID) string {
	val, err := id.Value()
	if err != nil || val == nil {
		return ""
	}
	str, ok := val.(string)
	if !ok {
		return ""
	}
	return str
}
