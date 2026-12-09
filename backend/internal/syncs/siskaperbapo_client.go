package syncs

import (
	"context"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	"golang.org/x/net/html"
	"golang.org/x/sync/errgroup"
)

const (
	DefaultSiskaperbapoURL        = "https://siskaperbapo.jatimprov.go.id/harga-komoditas"
	DefaultSiskaperbapoSourceName = "SISKAPERBAPO Jawa Timur"
	DefaultSiskaperbapoDisclaimer = "Data harga pangan wilayah Jawa Timur bersumber dari Sistem Informasi Ketersediaan dan Perkembangan Harga Bahan Pokok (SISKAPERBAPO) Dinas Perindustrian dan Perdagangan Provinsi Jawa Timur."
)

// SiskaperbapoCommodity mendefinisikan komoditas pangan dari SISKAPERBAPO Jatim
// yang melengkapi daftar komoditas PIHPS Bank Indonesia.
type SiskaperbapoCommodity struct {
	ID       string
	Name     string
	Unit     string
	Category string
}

// DefaultSiskaperbapoCommodities berisi daftar komoditas bahan pangan Jawa Timur
// di SISKAPERBAPO yang belum tersedia di PIHPS Bank Indonesia.
var DefaultSiskaperbapoCommodities = []SiskaperbapoCommodity{
	{ID: "46", Name: "Tomat", Unit: "kg", Category: "Sayuran"},
	{ID: "47", Name: "Wortel", Unit: "kg", Category: "Sayuran"},
	{ID: "45", Name: "Kentang", Unit: "kg", Category: "Sayuran"},
	{ID: "44", Name: "Kol/Kubis", Unit: "kg", Category: "Sayuran"},
	{ID: "48", Name: "Buncis", Unit: "kg", Category: "Sayuran"},
	{ID: "30", Name: "Tepung Terigu", Unit: "kg", Category: "Bahan Pokok"},
	{ID: "28", Name: "Garam Beryodium Halus", Unit: "kg", Category: "Bumbu"},
	{ID: "40", Name: "Ikan Asin Teri", Unit: "kg", Category: "Ikan"},
	{ID: "58", Name: "Ikan Bandeng", Unit: "kg", Category: "Ikan"},
	{ID: "59", Name: "Ikan Kembung", Unit: "kg", Category: "Ikan"},
	{ID: "60", Name: "Ikan Tongkol", Unit: "kg", Category: "Ikan"},
	{ID: "61", Name: "Ikan Tuna", Unit: "kg", Category: "Ikan"},
	{ID: "62", Name: "Ikan Cakalang", Unit: "kg", Category: "Ikan"},
	{ID: "41", Name: "Kacang Hijau", Unit: "kg", Category: "Kacang-kacangan"},
	{ID: "42", Name: "Kacang Tanah", Unit: "kg", Category: "Kacang-kacangan"},
	{ID: "33", Name: "Kacang Kedelai Lokal", Unit: "kg", Category: "Kacang-kacangan"},
	{ID: "25", Name: "Jagung Pipilan Kering", Unit: "kg", Category: "Bahan Pokok"},
	{ID: "43", Name: "Ketela Pohon", Unit: "kg", Category: "Bahan Pokok"},
}

type SiskaperbapoRegionPrice struct {
	RegionName  string
	RegionLevel string // "provinsi" atau "kabupaten_kota"
	Prices      map[string]int64
}

type SiskaperbapoCommodityPrices struct {
	Commodity SiskaperbapoCommodity
	Dates     []string
	Regions   []SiskaperbapoRegionPrice
}

type SiskaperbapoClient struct {
	endpoint   string
	httpClient *http.Client
}

func NewSiskaperbapoClient(endpoint string) *SiskaperbapoClient {
	if strings.TrimSpace(endpoint) == "" {
		endpoint = DefaultSiskaperbapoURL
	}
	return &SiskaperbapoClient{
		endpoint: strings.TrimSpace(endpoint),
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

func (c *SiskaperbapoClient) Endpoint() string {
	return c.endpoint
}

// FetchCommodity mengambil dan mem-parsing tabel harga 7 hari terakhir
// untuk satu komoditas di Jawa Timur dari SISKAPERBAPO.
func (c *SiskaperbapoClient) FetchCommodity(ctx context.Context, commodity SiskaperbapoCommodity) (*SiskaperbapoCommodityPrices, error) {
	form := url.Values{}
	form.Set("komoditas", commodity.ID)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return nil, fmt.Errorf("build request komoditas %s: %w", commodity.ID, err)
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", "BudgetIn-PriceSync/1.0 (+https://github.com/Madboksu/BudgetIn)")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request siskaperbapo komoditas %s: %w", commodity.ID, err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("siskaperbapo HTTP %d untuk komoditas %s", resp.StatusCode, commodity.ID)
	}

	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return nil, fmt.Errorf("read response komoditas %s: %w", commodity.ID, err)
	}

	return ParseSiskaperbapoHTML(string(body), commodity)
}

// FetchAllDefault mengambil semua komoditas pangan Jawa Timur secara paralel terbatas.
func (c *SiskaperbapoClient) FetchAllDefault(ctx context.Context) ([]SiskaperbapoCommodityPrices, error) {
	results := make([]SiskaperbapoCommodityPrices, 0, len(DefaultSiskaperbapoCommodities))
	var mu sync.Mutex

	g, gctx := errgroup.WithContext(ctx)
	g.SetLimit(4)

	for _, comm := range DefaultSiskaperbapoCommodities {
		comm := comm
		g.Go(func() error {
			parsed, err := c.FetchCommodity(gctx, comm)
			if err != nil {
				return err
			}
			mu.Lock()
			results = append(results, *parsed)
			mu.Unlock()
			return nil
		})
	}

	if err := g.Wait(); err != nil {
		return nil, err
	}
	return results, nil
}

// ParseSiskaperbapoHTML mengekstrak tanggal serta harga per provinsi dan kab/kota Jawa Timur
// dari HTML tabel halaman /harga-komoditas SISKAPERBAPO.
func ParseSiskaperbapoHTML(htmlContent string, commodity SiskaperbapoCommodity) (*SiskaperbapoCommodityPrices, error) {
	doc, err := html.Parse(strings.NewReader(htmlContent))
	if err != nil {
		return nil, fmt.Errorf("parse html: %w", err)
	}

	table := findPriceTable(doc)
	if table == nil {
		return nil, fmt.Errorf("tabel harga siskaperbapo tidak ditemukan untuk komoditas %s (%s)", commodity.ID, commodity.Name)
	}

	rows := collectTableRows(table)
	if len(rows) == 0 {
		return nil, fmt.Errorf("tabel harga kosong untuk komoditas %s", commodity.ID)
	}

	var dates []string
	type kabAggregator struct {
		name         string
		directPrices map[string]int64
		marketSum    map[string]int64
		marketCount  map[string]int64
	}

	var provPrices map[string]int64
	kabOrder := make([]*kabAggregator, 0, 38)
	var currentKab *kabAggregator

	for _, row := range rows {
		if len(row.headers) >= 3 && len(dates) == 0 {
			for _, h := range row.headers[2:] {
				d := strings.TrimSpace(h)
				if _, err := time.Parse("2006-01-02", d); err == nil {
					dates = append(dates, d)
				}
			}
			continue
		}

		if len(row.cells) < 2+len(dates) || len(dates) == 0 {
			continue
		}

		no := strings.TrimSpace(row.cells[0])
		lokasi := strings.TrimSpace(row.cells[1])
		if no == "" || lokasi == "" {
			continue
		}

		if no == "#" {
			provPrices = make(map[string]int64, len(dates))
			for i, d := range dates {
				if p := parseRupiahCell(row.cells[2+i]); p > 0 {
					provPrices[d] = p
				}
			}
			continue
		}

		// Baris pasar turunan bernomor seperti "1.1", "1.2", dst.
		if strings.Contains(no, ".") {
			if currentKab == nil {
				continue
			}
			for i, d := range dates {
				if p := parseRupiahCell(row.cells[2+i]); p > 0 {
					currentKab.marketSum[d] += p
					currentKab.marketCount[d]++
				}
			}
			continue
		}

		// Baris Kab/Kota bernomor bulat ("1", "2", ...).
		if _, err := strconv.Atoi(no); err == nil {
			agg := &kabAggregator{
				name:         lokasi,
				directPrices: make(map[string]int64, len(dates)),
				marketSum:    make(map[string]int64, len(dates)),
				marketCount:  make(map[string]int64, len(dates)),
			}
			for i, d := range dates {
				if p := parseRupiahCell(row.cells[2+i]); p > 0 {
					agg.directPrices[d] = p
				}
			}
			kabOrder = append(kabOrder, agg)
			currentKab = agg
		}
	}

	if len(dates) == 0 {
		return nil, fmt.Errorf("header tanggal tidak ditemukan untuk komoditas %s", commodity.ID)
	}

	regions := make([]SiskaperbapoRegionPrice, 0, 1+len(kabOrder))
	if len(provPrices) > 0 {
		regions = append(regions, SiskaperbapoRegionPrice{
			RegionName:  DefaultTargetProvince,
			RegionLevel: "provinsi",
			Prices:      provPrices,
		})
	}

	for _, agg := range kabOrder {
		merged := make(map[string]int64, len(dates))
		for _, d := range dates {
			if p := agg.directPrices[d]; p > 0 {
				merged[d] = p
			} else if cnt := agg.marketCount[d]; cnt > 0 {
				merged[d] = int64(math.Round(float64(agg.marketSum[d]) / float64(cnt)))
			}
		}
		if len(merged) == 0 {
			continue
		}
		regions = append(regions, SiskaperbapoRegionPrice{
			RegionName:  agg.name,
			RegionLevel: "kabupaten_kota",
			Prices:      merged,
		})
	}

	return &SiskaperbapoCommodityPrices{
		Commodity: commodity,
		Dates:     dates,
		Regions:   regions,
	}, nil
}

func parseRupiahCell(raw string) int64 {
	s := strings.TrimSpace(raw)
	if s == "" || s == "-" || s == "0" {
		return 0
	}
	s = strings.ReplaceAll(s, ".", "")
	s = strings.ReplaceAll(s, ",", "")
	val, err := strconv.ParseInt(s, 10, 64)
	if err != nil || val <= 0 {
		return 0
	}
	return val
}

type tableRowData struct {
	headers []string
	cells   []string
}

func findPriceTable(n *html.Node) *html.Node {
	if n.Type == html.ElementNode && n.Data == "table" {
		text := nodeText(n)
		if strings.Contains(text, "Lokasi") && strings.Contains(text, "No") {
			return n
		}
	}
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		if found := findPriceTable(c); found != nil {
			return found
		}
	}
	return nil
}

func collectTableRows(table *html.Node) []tableRowData {
	var rows []tableRowData
	var walk func(*html.Node)
	walk = func(n *html.Node) {
		if n.Type == html.ElementNode && n.Data == "tr" {
			var r tableRowData
			for c := n.FirstChild; c != nil; c = c.NextSibling {
				if c.Type != html.ElementNode {
					continue
				}
				switch c.Data {
				case "th":
					r.headers = append(r.headers, nodeText(c))
				case "td":
					r.cells = append(r.cells, nodeText(c))
				}
			}
			if len(r.headers) > 0 || len(r.cells) > 0 {
				rows = append(rows, r)
			}
			return
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	walk(table)
	return rows
}

func nodeText(n *html.Node) string {
	var sb strings.Builder
	var walk func(*html.Node)
	walk = func(cur *html.Node) {
		if cur.Type == html.TextNode {
			sb.WriteString(cur.Data)
		}
		for c := cur.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	walk(n)
	return strings.TrimSpace(sb.String())
}
