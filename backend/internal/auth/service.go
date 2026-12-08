package auth

import (
	"context"
	"errors"
	"os"
	"time"

	"budgetin/backend/internal/auth/db"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidCredentials = errors.New("email atau password salah")
	ErrInvalidToken       = errors.New("token sesi tidak valid")
)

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

func (s *Service) Register(ctx context.Context, name, email, password, role string) (db.CreateUserRow, error) {
	if role == "" {
		role = "user"
	}
	hashed, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return db.CreateUserRow{}, err
	}

	return s.q.CreateUser(ctx, db.CreateUserParams{
		Name:         name,
		Email:        email,
		PasswordHash: string(hashed),
		Role:         role,
	})
}

func (s *Service) Login(ctx context.Context, email, password string) (string, db.User, error) {
	user, err := s.q.GetUserByEmail(ctx, email)
	if err != nil {
		return "", db.User{}, ErrInvalidCredentials
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		return "", db.User{}, ErrInvalidCredentials
	}

	claims := Claims{
		UserID: uuidToString(user.ID),
		Role:   user.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString(s.jwtSecret)
	if err != nil {
		return "", db.User{}, err
	}

	return signed, user, nil
}

func (s *Service) VerifyToken(tokenStr string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(tokenStr, &Claims{}, func(t *jwt.Token) (any, error) {
		return s.jwtSecret, nil
	})
	if err != nil || !token.Valid {
		return nil, ErrInvalidToken
	}
	claims, ok := token.Claims.(*Claims)
	if !ok {
		return nil, ErrInvalidToken
	}
	return claims, nil
}

func uuidToString(id pgtype.UUID) string {
	val, err := id.Value()
	if err != nil || val == nil {
		return ""
	}
	return val.(string)
}
