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

func TestParseIngredientsField_CleanAmbiguousNamesAndUnits(t *testing.T) {
	raw := "Bumbu Halus :--2 btr telur, kocok lepas--1 butir telur. Kocok lepas--3 lmbr daun jeruk, buang tulang--2 cm jahe, memarkan--Garam sck--100gr fillet ayam--4 siung bawang putih geprek--5 siung bawang merah, iris halus"
	items := ParseIngredientsField(raw)
	if len(items) != 8 {
		t.Fatalf("expected 8 items (skipping section header), got %d: %+v", len(items), items)
	}

	want := []struct {
		qty     float64
		unit    string
		rawName string
		status  string
	}{
		{2, "butir", "telur", "matched"},
		{1, "butir", "telur", "matched"},
		{3, "lembar", "daun jeruk", "pantry_staple"},
		{1, "ruas", "jahe", "pantry_staple"},
		{1, "secukupnya", "Garam", "pantry_staple"},
		{100, "g", "fillet ayam", "matched"},
		{4, "siung", "bawang putih", "matched"},
		{5, "siung", "bawang merah", "matched"},
	}

	for i, w := range want {
		got := items[i]
		if got.Quantity != w.qty || got.Unit != w.unit || got.RawName != w.rawName || got.MatchStatus != w.status {
			t.Errorf("item[%d] = (%v, %q, %q, %q), want (%v, %q, %q, %q)",
				i, got.Quantity, got.Unit, got.RawName, got.MatchStatus,
				w.qty, w.unit, w.rawName, w.status)
		}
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
	if got := UnitToKg("ruas", "laos"); math.Abs(got-0.015) > 1e-9 {
		t.Errorf("expected 0.015, got %v", got)
	}
}

func TestNormalizeQuantityAndUnit_StandardizedRules(t *testing.T) {
	// Laos / lengkuas / jahe / kunyit wajib 'ruas' (tidak campur gram/cm/ruas jari)
	raw := "1 ruas jari laos--30 gram lengkuas--4 cm jahe--2 lembar daun salam--1 batang serai--500 gram daging ayam--1.5 liter air--secukupnya garam"
	items := ParseIngredientsField(raw)
	if len(items) != 8 {
		t.Fatalf("expected 8 items, got %d: %+v", len(items), items)
	}

	if items[0].Quantity != 1 || items[0].Unit != "ruas" || items[0].RawName != "laos" {
		t.Errorf("expected 1 ruas laos, got %+v", items[0])
	}
	if items[1].Quantity != 2 || items[1].Unit != "ruas" {
		t.Errorf("expected 30g lengkuas -> 2 ruas, got %+v", items[1])
	}
	if items[2].Quantity != 2 || items[2].Unit != "ruas" {
		t.Errorf("expected 4cm jahe -> 2 ruas, got %+v", items[2])
	}
	if items[3].Unit != "lembar" {
		t.Errorf("expected lembar for daun salam, got %+v", items[3])
	}
	if items[4].Unit != "batang" {
		t.Errorf("expected batang for serai, got %+v", items[4])
	}
	if items[5].Quantity != 500 || items[5].Unit != "g" {
		t.Errorf("expected 500 g daging ayam, got %+v", items[5])
	}
	if items[6].Quantity != 1.5 || items[6].Unit != "l" {
		t.Errorf("expected 1.5 l air, got %+v", items[6])
	}
	if items[7].Unit != "secukupnya" {
		t.Errorf("expected secukupnya for garam, got %+v", items[7])
	}
}

func TestClassifyIngredient_ExcludesFalsePositives(t *testing.T) {
	cases := []struct {
		rawName    string
		wantKey    string
		wantStatus string
	}{
		// False positives yang WAJIB ditolak (unmatched, bukan PIHPS)
		{rawName: "minyak wijen", wantKey: "", wantStatus: "unmatched"},
		{rawName: "minyak ikan", wantKey: "", wantStatus: "unmatched"},
		{rawName: "minyak zaitun", wantKey: "", wantStatus: "unmatched"},
		{rawName: "gula merah", wantKey: "", wantStatus: "unmatched"},
		{rawName: "gula jawa", wantKey: "", wantStatus: "unmatched"},
		{rawName: "gula aren", wantKey: "", wantStatus: "unmatched"},
		{rawName: "tepung beras", wantKey: "", wantStatus: "unmatched"},
		{rawName: "beras ketan", wantKey: "", wantStatus: "unmatched"},
		{rawName: "bawang bombay", wantKey: "", wantStatus: "unmatched"},
		{rawName: "bawang putih bubuk", wantKey: "", wantStatus: "unmatched"},
		{rawName: "saus cabai", wantKey: "", wantStatus: "unmatched"},
		{rawName: "cabai hijau besar", wantKey: "", wantStatus: "unmatched"},
		{rawName: "telur puyuh", wantKey: "", wantStatus: "unmatched"},
		{rawName: "telur asin", wantKey: "", wantStatus: "unmatched"},
		{rawName: "bakso sapi", wantKey: "", wantStatus: "unmatched"},
		{rawName: "sosis ayam", wantKey: "", wantStatus: "unmatched"},
		{rawName: "ceker ayam", wantKey: "", wantStatus: "unmatched"},

		// Kecocokan PIHPS yang benar (termasuk "telur ayam" -> telur ayam, BUKAN daging ayam!)
		{rawName: "minyak goreng", wantKey: "pihps:minyak goreng", wantStatus: "matched"},
		{rawName: "gula pasir", wantKey: "pihps:gula pasir", wantStatus: "matched"},
		{rawName: "telur ayam", wantKey: "pihps:telur ayam", wantStatus: "matched"},
		{rawName: "daging ayam fillet", wantKey: "pihps:daging ayam", wantStatus: "matched"},
		{rawName: "daging sapi bagus, iris tipis-tipis", wantKey: "pihps:daging sapi", wantStatus: "matched"},
		{rawName: "bawang putih", wantKey: "pihps:bawang putih", wantStatus: "matched"},
		{rawName: "cabai rawit merah", wantKey: "pihps:cabai rawit", wantStatus: "matched"},
		{rawName: "ikan pindang tongkol", wantKey: "siskaperbapo:ikan tongkol", wantStatus: "matched"},
		{rawName: "kol iris tipis", wantKey: "siskaperbapo:kol/kubis", wantStatus: "matched"},
	}

	for _, tc := range cases {
		t.Run(tc.rawName, func(t *testing.T) {
			gotKey, gotStatus := classifyIngredient(tc.rawName)
			if gotKey != tc.wantKey || gotStatus != tc.wantStatus {
				t.Fatalf("classifyIngredient(%q) = (%q, %q), want (%q, %q)",
					tc.rawName, gotKey, gotStatus, tc.wantKey, tc.wantStatus)
			}
		})
	}
}
