package syncs

import (
	"math"
	"testing"
)

func TestParseIngredientsField(t *testing.T) {
	raw := "1/4 kg ayam--3 buah cabai hijau besar--7 buah cabai merah rawit--3 siung bawang putih--secukupnya Garam--1 1/2 Gelas Air--"
	items := ParseIngredientsField(raw)
	if len(items) != 6 {
		t.Fatalf("expected 6 items, got %d: %+v", len(items), items)
	}

	if items[0].Quantity != 0.25 || items[0].Unit != "kg" || items[0].MatchKey != "pihps:daging ayam" {
		t.Errorf("unexpected item[0]: %+v", items[0])
	}
	if items[2].Quantity != 7 || items[2].Unit != "buah" || items[2].MatchKey != "pihps:cabai rawit" {
		t.Errorf("unexpected item[2]: %+v", items[2])
	}
	if items[3].Quantity != 3 || items[3].Unit != "siung" || items[3].MatchKey != "pihps:bawang putih" {
		t.Errorf("unexpected item[3]: %+v", items[3])
	}
	if items[4].MatchStatus != "pantry_staple" {
		t.Errorf("expected Garam to be pantry_staple, got %+v", items[4])
	}
	if math.Abs(items[5].Quantity-1.5) > 1e-6 || items[5].MatchStatus != "pantry_staple" {
		t.Errorf("unexpected item[5]: %+v", items[5])
	}
}

func TestUnitToKg(t *testing.T) {
	if got := UnitToKg("gram", "ayam"); math.Abs(got-0.001) > 1e-9 {
		t.Errorf("expected 0.001, got %v", got)
	}
	if got := UnitToKg("butir", "telur ayam"); math.Abs(got-0.06) > 1e-9 {
		t.Errorf("expected 0.06, got %v", got)
	}
	if got := UnitToKg("siung", "bawang putih"); math.Abs(got-0.005) > 1e-9 {
		t.Errorf("expected 0.005, got %v", got)
	}
}
