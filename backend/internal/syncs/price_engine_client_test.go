package syncs

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func TestPriceEngineClient_Endpoints(t *testing.T) {
	client := NewPriceEngineClient("http://price-engine.test")
	client.httpClient = &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			var body string
			status := http.StatusOK

			switch r.URL.Path {
			case "/komoditas":
				body = `{
					"sumber": "PIHPS Bank Indonesia",
					"tanggal_update": "2026-08-16T07:30:00Z",
					"disclaimer": "Agregator tidak resmi",
					"data": [
						{"id": "com_1", "nama": "Beras Kualitas Bawah I", "satuan": "kg", "urutan": 1, "kategori": "Beras"}
					]
				}`
			case "/wilayah":
				if got := r.URL.Query().Get("provinsi"); got != "Jawa Timur" {
					t.Errorf("expected provinsi=Jawa Timur, got %q", got)
				}
				body = `{
					"sumber": "PIHPS Bank Indonesia",
					"tanggal_update": "2026-08-16T07:30:00Z",
					"disclaimer": "Agregator tidak resmi",
					"data": [
						{"level": "provinsi", "nama": "Jawa Timur", "provinsi": null},
						{"level": "kabupaten_kota", "nama": "Kota Surabaya", "provinsi": "Jawa Timur"}
					]
				}`
			case "/harga/terbaru":
				if got := r.URL.Query().Get("provinsi"); got != "Jawa Timur" {
					t.Errorf("expected provinsi=Jawa Timur, got %q", got)
				}
				body = `{
					"sumber": "PIHPS Bank Indonesia",
					"tanggal_update": "2026-08-16T07:30:00Z",
					"disclaimer": "Agregator tidak resmi",
					"tanggal": "2026-08-14",
					"data": [
						{
							"komoditas": {"id": "com_1", "nama": "Beras Kualitas Bawah I", "satuan": "kg"},
							"harga": [
								{"wilayah": {"level": "provinsi", "nama": "Jawa Timur", "provinsi": null}, "harga": 13550},
								{"wilayah": {"level": "kabupaten_kota", "nama": "Kota Surabaya", "provinsi": "Jawa Timur"}, "harga": 15150}
							]
						}
					]
				}`
			default:
				status = http.StatusNotFound
				body = `{"error":"not found"}`
			}

			return &http.Response{
				StatusCode: status,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       io.NopCloser(strings.NewReader(body)),
			}, nil
		}),
	}

	ctx := context.Background()

	kom, err := client.GetKomoditas(ctx)
	if err != nil {
		t.Fatalf("GetKomoditas error: %v", err)
	}
	if len(kom.Data) != 1 || kom.Data[0].ID != "com_1" {
		t.Fatalf("unexpected komoditas: %+v", kom.Data)
	}

	wil, err := client.GetWilayahByProvinsi(ctx, DefaultTargetProvince)
	if err != nil {
		t.Fatalf("GetWilayahByProvinsi error: %v", err)
	}
	if len(wil.Data) != 2 || wil.Data[1].Nama != "Kota Surabaya" {
		t.Fatalf("unexpected wilayah: %+v", wil.Data)
	}

	snap, err := client.GetLatestPricesByProvinsi(ctx, DefaultTargetProvince)
	if err != nil {
		t.Fatalf("GetLatestPricesByProvinsi error: %v", err)
	}
	if snap.Tanggal == nil || *snap.Tanggal != "2026-08-14" {
		t.Fatalf("unexpected tanggal: %v", snap.Tanggal)
	}
	if len(snap.Data) != 1 || len(snap.Data[0].Harga) != 2 || snap.Data[0].Harga[1].Harga != 15150 {
		t.Fatalf("unexpected snapshot: %+v", snap.Data)
	}
}
