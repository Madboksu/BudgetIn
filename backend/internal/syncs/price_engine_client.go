package syncs

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

const (
	DefaultPriceEngineURL = "https://harga-pangan.fly.dev"
	DefaultTargetProvince = "Jawa Timur"
)

type PriceEngineClient struct {
	baseURL    string
	httpClient *http.Client
}

func NewPriceEngineClient(baseURL string) *PriceEngineClient {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = os.Getenv("PRICE_ENGINE_URL")
	}
	if strings.TrimSpace(baseURL) == "" {
		baseURL = DefaultPriceEngineURL
	}
	return &PriceEngineClient{
		baseURL: strings.TrimRight(baseURL, "/"),
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

func (c *PriceEngineClient) BaseURL() string {
	return c.baseURL
}

type PEKomoditas struct {
	ID       string  `json:"id"`
	Nama     string  `json:"nama"`
	Satuan   string  `json:"satuan"`
	Urutan   int     `json:"urutan"`
	Kategori *string `json:"kategori"`
}

type PEKomoditasResponse struct {
	Sumber        string        `json:"sumber"`
	TanggalUpdate string        `json:"tanggal_update"`
	Disclaimer    string        `json:"disclaimer"`
	Data          []PEKomoditas `json:"data"`
}

type PEWilayah struct {
	Level    string  `json:"level"`
	Nama     string  `json:"nama"`
	Provinsi *string `json:"provinsi"`
}

type PEWilayahResponse struct {
	Sumber        string      `json:"sumber"`
	TanggalUpdate string      `json:"tanggal_update"`
	Disclaimer    string      `json:"disclaimer"`
	Data          []PEWilayah `json:"data"`
}

type PEKomoditasRef struct {
	ID     string `json:"id"`
	Nama   string `json:"nama"`
	Satuan string `json:"satuan"`
}

type PEWilayahHarga struct {
	Wilayah PEWilayah `json:"wilayah"`
	Harga   int64     `json:"harga"`
}

type PEKomoditasHarga struct {
	Komoditas PEKomoditasRef   `json:"komoditas"`
	Harga     []PEWilayahHarga `json:"harga"`
}

type PESnapshotResponse struct {
	Sumber        string             `json:"sumber"`
	TanggalUpdate string             `json:"tanggal_update"`
	Disclaimer    string             `json:"disclaimer"`
	Tanggal       *string            `json:"tanggal"`
	Data          []PEKomoditasHarga `json:"data"`
}

type PERiwayatPoint struct {
	Tanggal string `json:"tanggal"`
	Harga   int64  `json:"harga"`
}

type PEHistorisItem struct {
	Komoditas PEKomoditasRef   `json:"komoditas"`
	Wilayah   PEWilayah        `json:"wilayah"`
	Riwayat   []PERiwayatPoint `json:"riwayat"`
}

type PEHistorisResponse struct {
	Sumber        string           `json:"sumber"`
	TanggalUpdate string           `json:"tanggal_update"`
	Disclaimer    string           `json:"disclaimer"`
	Data          []PEHistorisItem `json:"data"`
}

func (c *PriceEngineClient) GetKomoditas(ctx context.Context) (*PEKomoditasResponse, error) {
	var out PEKomoditasResponse
	if err := c.getJSON(ctx, "/komoditas", nil, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

func (c *PriceEngineClient) GetWilayahByProvinsi(ctx context.Context, provinsi string) (*PEWilayahResponse, error) {
	params := url.Values{}
	if provinsi != "" {
		params.Set("provinsi", provinsi)
	}
	var out PEWilayahResponse
	if err := c.getJSON(ctx, "/wilayah", params, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

func (c *PriceEngineClient) GetLatestPricesByProvinsi(ctx context.Context, provinsi string) (*PESnapshotResponse, error) {
	params := url.Values{}
	if provinsi != "" {
		params.Set("provinsi", provinsi)
	}
	var out PESnapshotResponse
	if err := c.getJSON(ctx, "/harga/terbaru", params, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

func (c *PriceEngineClient) GetHistoryByProvinsi(ctx context.Context, komoditasID, provinsi string, days int) (*PEHistorisResponse, error) {
	if days <= 0 {
		days = 30
	}
	if days > 90 {
		days = 90
	}
	params := url.Values{}
	params.Set("komoditas", komoditasID)
	if provinsi != "" {
		params.Set("provinsi", provinsi)
	}
	params.Set("hari", fmt.Sprintf("%d", days))

	var out PEHistorisResponse
	if err := c.getJSON(ctx, "/harga/historis", params, &out); err != nil {
		return nil, err
	}
	return &out, nil
}

func (c *PriceEngineClient) getJSON(ctx context.Context, path string, params url.Values, dst any) error {
	endpoint := c.baseURL + path
	if len(params) > 0 {
		endpoint += "?" + params.Encode()
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return fmt.Errorf("create request %s: %w", path, err)
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "budgetin-backend/1.0")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("request %s: %w", path, err)
	}
	defer func() { _ = resp.Body.Close() }()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return fmt.Errorf("read response %s: %w", path, err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("price engine %s returned HTTP %d: %s", path, resp.StatusCode, strings.TrimSpace(string(body)))
	}

	if err := json.Unmarshal(body, dst); err != nil {
		return fmt.Errorf("decode response %s: %w", path, err)
	}
	return nil
}
