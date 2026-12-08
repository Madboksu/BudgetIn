package api

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func TestAuthLiveDBSmoke(t *testing.T) {
	if os.Getenv("RUN_LIVE_DB_TEST") != "1" {
		t.Skip("set RUN_LIVE_DB_TEST=1 to run live Neon PostgreSQL auth integration test")
	}

	_ = godotenv.Load("../../.env")
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		t.Fatal("DATABASE_URL is not set in backend/.env")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		t.Fatalf("failed to connect to Neon DB: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		t.Fatalf("failed to ping Neon DB: %v", err)
	}

	router := NewRouter(pool)

	// 1. Health check
	healthRec := httptest.NewRecorder()
	router.ServeHTTP(healthRec, httptest.NewRequest(http.MethodGet, "/healthz", nil))
	if healthRec.Code != http.StatusOK {
		t.Fatalf("expected /healthz 200, got %d: %s", healthRec.Code, healthRec.Body.String())
	}

	testEmail := fmt.Sprintf("smoke-%d@budgetin.local", time.Now().UnixNano())
	testPassword := "BudgetInSmoke123!"
	defer func() {
		cleanupCtx, cleanupCancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cleanupCancel()
		_, _ = pool.Exec(cleanupCtx, "DELETE FROM users WHERE email = $1", testEmail)
	}()

	// 2. Register
	regBody, _ := json.Marshal(map[string]string{
		"name":     "Smoke Test User",
		"email":    testEmail,
		"password": testPassword,
	})
	regRec := httptest.NewRecorder()
	regReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(regBody))
	regReq.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(regRec, regReq)
	if regRec.Code != http.StatusCreated {
		t.Fatalf("expected register 201, got %d: %s", regRec.Code, regRec.Body.String())
	}

	regCookies := regRec.Result().Cookies()
	if len(regCookies) == 0 {
		t.Fatal("expected session_token cookie after register")
	}

	// 3. Get /me using session cookie from register
	meRec := httptest.NewRecorder()
	meReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	for _, c := range regCookies {
		meReq.AddCookie(c)
	}
	router.ServeHTTP(meRec, meReq)
	if meRec.Code != http.StatusOK {
		t.Fatalf("expected /me 200, got %d: %s", meRec.Code, meRec.Body.String())
	}

	// 4. Duplicate register returns 409
	dupRec := httptest.NewRecorder()
	dupReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(regBody))
	dupReq.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(dupRec, dupReq)
	if dupRec.Code != http.StatusConflict {
		t.Fatalf("expected duplicate register 409, got %d: %s", dupRec.Code, dupRec.Body.String())
	}

	// 5. Login with valid password
	loginBody, _ := json.Marshal(map[string]any{
		"email":       testEmail,
		"password":    testPassword,
		"remember_me": true,
	})
	loginRec := httptest.NewRecorder()
	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(loginBody))
	loginReq.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(loginRec, loginReq)
	if loginRec.Code != http.StatusOK {
		t.Fatalf("expected login 200, got %d: %s", loginRec.Code, loginRec.Body.String())
	}

	// 6. Login with wrong password returns 401
	badBody, _ := json.Marshal(map[string]string{
		"email":    testEmail,
		"password": "WrongPassword999!",
	})
	badRec := httptest.NewRecorder()
	badReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(badBody))
	badReq.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(badRec, badReq)
	if badRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected wrong-password login 401, got %d: %s", badRec.Code, badRec.Body.String())
	}

	// 7. Logout clears cookie
	logoutRec := httptest.NewRecorder()
	router.ServeHTTP(logoutRec, httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil))
	if logoutRec.Code != http.StatusOK {
		t.Fatalf("expected logout 200, got %d: %s", logoutRec.Code, logoutRec.Body.String())
	}
}
