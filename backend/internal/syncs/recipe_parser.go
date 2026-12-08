package syncs

import (
	"math"
	"regexp"
	"strconv"
	"strings"
)

type ParsedIngredient struct {
	RawName     string
	Quantity    float64
	Unit        string
	MatchKey    string // keyword/code untuk dicocokkan dengan master ingredients
	MatchStatus string // "matched", "pantry_staple", "unmatched"
}

// LocalBaselineIngredient mendefinisikan bahan umum non-PIHPS (seperti tahu, tempe, ikan, kecap)
// agar resep rumahan tetap memiliki estimasi biaya yang realistis.
type LocalBaselineIngredient struct {
	ExternalCode string
	Name         string
	Category     string
	BaseUnit     string
	DefaultPrice float64 // Rupiah per 1 BaseUnit
}

var LocalBaselineIngredients = []LocalBaselineIngredient{
	{ExternalCode: "local_tahu", Name: "Tahu Putih", Category: "Protein Nabati", BaseUnit: "kg", DefaultPrice: 14000},
	{ExternalCode: "local_tempe", Name: "Tempe", Category: "Protein Nabati", BaseUnit: "kg", DefaultPrice: 16000},
	{ExternalCode: "local_ikan", Name: "Ikan Segar", Category: "Ikan & Seafood", BaseUnit: "kg", DefaultPrice: 38000},
	{ExternalCode: "local_udang", Name: "Udang Segar", Category: "Ikan & Seafood", BaseUnit: "kg", DefaultPrice: 75000},
	{ExternalCode: "local_kambing", Name: "Daging Kambing", Category: "Daging", BaseUnit: "kg", DefaultPrice: 145000},
	{ExternalCode: "local_kecap", Name: "Kecap Manis", Category: "Bumbu & Saus", BaseUnit: "kg", DefaultPrice: 28000},
	{ExternalCode: "local_santan", Name: "Santan Kelapa", Category: "Bumbu & Saus", BaseUnit: "kg", DefaultPrice: 24000},
	{ExternalCode: "local_tomat", Name: "Tomat Merah", Category: "Sayuran", BaseUnit: "kg", DefaultPrice: 14000},
	{ExternalCode: "local_wortel", Name: "Wortel", Category: "Sayuran", BaseUnit: "kg", DefaultPrice: 15000},
	{ExternalCode: "local_kentang", Name: "Kentang", Category: "Sayuran", BaseUnit: "kg", DefaultPrice: 18000},
	{ExternalCode: "local_sayur", Name: "Sayuran Hijau", Category: "Sayuran", BaseUnit: "kg", DefaultPrice: 12000},
	{ExternalCode: "local_tepung", Name: "Tepung Terigu", Category: "Bahan Pokok", BaseUnit: "kg", DefaultPrice: 13000},
	{ExternalCode: "local_mie", Name: "Mie / Bihun", Category: "Bahan Pokok", BaseUnit: "kg", DefaultPrice: 18000},
}

var knownUnits = map[string]string{
	"kg":          "kg",
	"kilogram":    "kg",
	"kilo":        "kg",
	"gr":          "gram",
	"g":           "gram",
	"gram":        "gram",
	"ons":         "ons",
	"l":           "liter",
	"liter":       "liter",
	"ml":          "ml",
	"mililiter":   "ml",
	"ekor":        "ekor",
	"butir":       "butir",
	"siung":       "siung",
	"buah":        "buah",
	"bh":          "buah",
	"biji":        "buah",
	"potong":      "potong",
	"ptg":         "potong",
	"papan":       "papan",
	"kotak":       "kotak",
	"bungkus":     "bungkus",
	"bks":         "bungkus",
	"sachet":      "sachet",
	"sct":         "sachet",
	"ikat":        "ikat",
	"batang":      "batang",
	"btg":         "batang",
	"lembar":      "lembar",
	"lbr":         "lembar",
	"ruas":        "ruas",
	"sdm":         "sdm",
	"sdt":         "sdt",
	"gelas":       "gelas",
	"cup":         "gelas",
	"secukupnya":  "secukupnya",
	"seperlunya":  "secukupnya",
	"sesuai":      "secukupnya",
}

var parenRegex = regexp.MustCompile(`\([^)]*\)`)
var multiSpaceRegex = regexp.MustCompile(`\s+`)

// ParseIngredientsField memecah string kolom Ingredients dari Indonesian_Food_Recipes.csv
// (dipisahkan dengan "--") menjadi daftar bahan terstruktur.
func ParseIngredientsField(rawField string) []ParsedIngredient {
	parts := strings.Split(rawField, "--")
	out := make([]ParsedIngredient, 0, len(parts))

	for _, part := range parts {
		clean := strings.TrimSpace(parenRegex.ReplaceAllString(part, " "))
		clean = multiSpaceRegex.ReplaceAllString(clean, " ")
		if clean == "" {
			continue
		}

		qty, unit, name := parseSingleIngredientLine(clean)
		if name == "" {
			continue
		}

		matchKey, status := classifyIngredient(name)
		out = append(out, ParsedIngredient{
			RawName:     name,
			Quantity:    qty,
			Unit:        unit,
			MatchKey:    matchKey,
			MatchStatus: status,
		})
	}
	return out
}

func parseSingleIngredientLine(line string) (float64, string, string) {
	tokens := strings.Fields(line)
	if len(tokens) == 0 {
		return 1, "secukupnya", ""
	}

	idx := 0
	qty := 1.0
	hasQty := false

	// Tangani kata awal seperti "secukupnya Garam"
	if norm, ok := knownUnits[strings.ToLower(tokens[0])]; ok && norm == "secukupnya" {
		name := strings.TrimSpace(strings.Join(tokens[1:], " "))
		if name == "" {
			return 1, "secukupnya", ""
		}
		return 1, "secukupnya", name
	}

	// Parse angka atau pecahan: "1", "1/4", "1.5", "1,5", "1 1/2"
	if v, ok := parseNumberToken(tokens[idx]); ok {
		qty = v
		hasQty = true
		idx++
		if idx < len(tokens) {
			if frac, ok := parseFractionToken(tokens[idx]); ok {
				qty += frac
				idx++
			}
		}
	}

	unit := "buah"
	if !hasQty {
		unit = "secukupnya"
	}

	if idx < len(tokens) {
		lowerTok := strings.ToLower(strings.Trim(tokens[idx], ".,"))
		if norm, ok := knownUnits[lowerTok]; ok {
			unit = norm
			idx++
		}
	}

	name := strings.TrimSpace(strings.Join(tokens[idx:], " "))
	if name == "" && hasQty {
		return 0, "", ""
	}
	if name == "" {
		name = line
	}

	// Bersihkan kata "secukupnya" di akhir nama (mis. "Garam secukupnya")
	lowerName := strings.ToLower(name)
	for _, suffix := range []string{" secukupnya", " seperlunya", " sesuai selera"} {
		if strings.HasSuffix(lowerName, suffix) {
			name = strings.TrimSpace(name[:len(name)-len(suffix)])
			if !hasQty {
				unit = "secukupnya"
			}
			break
		}
	}

	if qty <= 0 || math.IsNaN(qty) || math.IsInf(qty, 0) {
		qty = 1
	}

	return qty, unit, name
}

func parseNumberToken(tok string) (float64, bool) {
	tok = strings.ReplaceAll(strings.TrimSpace(tok), ",", ".")
	if v, ok := parseFractionToken(tok); ok {
		return v, true
	}
	// Tangani rentang seperti "2-3" -> ambil rata-rata
	if strings.Contains(tok, "-") {
		parts := strings.Split(tok, "-")
		if len(parts) == 2 {
			a, err1 := strconv.ParseFloat(parts[0], 64)
			b, err2 := strconv.ParseFloat(parts[1], 64)
			if err1 == nil && err2 == nil && a > 0 && b > 0 {
				return (a + b) / 2, true
			}
		}
	}
	v, err := strconv.ParseFloat(tok, 64)
	if err != nil || v <= 0 {
		return 0, false
	}
	return v, true
}

func parseFractionToken(tok string) (float64, bool) {
	if !strings.Contains(tok, "/") {
		return 0, false
	}
	parts := strings.Split(tok, "/")
	if len(parts) != 2 {
		return 0, false
	}
	num, err1 := strconv.ParseFloat(parts[0], 64)
	den, err2 := strconv.ParseFloat(parts[1], 64)
	if err1 != nil || err2 != nil || den <= 0 || num <= 0 {
		return 0, false
	}
	return num / den, true
}

// classifyIngredient mengembalikan (matchKey, status):
// - "pihps:<keyword>" untuk bahan yang ada di PIHPS Bank Indonesia
// - "local_*" untuk bahan umum non-PIHPS (Estimasi Pasar Lokal)
// - "" + "pantry_staple" untuk bumbu dasar minor (garam, air, daun salam, dll.)
func classifyIngredient(rawName string) (string, string) {
	lower := strings.ToLower(rawName)

	// 1. Cek bumbu dasar / pantry staple (biaya minor, diabaikan dari estimasi belanja utama)
	pantryKeywords := []string{
		"air", "garam", "penyedap", "kaldu", "royco", "masako", "micin", "vetsin",
		"daun salam", "daun jeruk", "serai", "sereh", "kunyit", "jahe", "lengkuas", "laos",
		"kemiri", "ketumbar", "merica", "lada", "jeruk nipis", "jeruk limau", "cuka",
		"kayu manis", "cengkeh", "pala", "kapulaga", "jinten", "asam jawa", "terasi",
		"daun kemangi", "daun bawang", "seledri", "daun pandan", "vanili",
	}
	for _, kw := range pantryKeywords {
		if containsWordOrPhrase(lower, kw) {
			return "", "pantry_staple"
		}
	}

	// 2. Cek kecocokan ke komoditas PIHPS Bank Indonesia
	// Urutan penting: lebih spesifik dulu!
	pihpsRules := []struct {
		matchKeyword string
		pihpsHint    string
	}{
		{"bawang merah", "pihps:bawang merah"},
		{"bamer", "pihps:bawang merah"},
		{"bawang putih", "pihps:bawang putih"},
		{"baput", "pihps:bawang putih"},
		{"cabai rawit", "pihps:cabai rawit"},
		{"cabe rawit", "pihps:cabai rawit"},
		{"rawit", "pihps:cabai rawit"},
		{"cabai merah", "pihps:cabai merah"},
		{"cabe merah", "pihps:cabai merah"},
		{"cabai keriting", "pihps:cabai merah"},
		{"cabe keriting", "pihps:cabai merah"},
		{"cabai hijau", "pihps:cabai merah"},
		{"cabe hijau", "pihps:cabai merah"},
		{"cabai", "pihps:cabai merah"},
		{"cabe", "pihps:cabai merah"},
		{"daging sapi", "pihps:daging sapi"},
		{"iga sapi", "pihps:daging sapi"},
		{"sandung lamur", "pihps:daging sapi"},
		{"sapi", "pihps:daging sapi"},
		{"ayam", "pihps:daging ayam"},
		{"telur", "pihps:telur ayam"},
		{"telor", "pihps:telur ayam"},
		{"minyak goreng", "pihps:minyak goreng"},
		{"minyak sayur", "pihps:minyak goreng"},
		{"minyak", "pihps:minyak goreng"},
		{"gula pasir", "pihps:gula pasir"},
		{"gula merah", "pihps:gula pasir"},
		{"gula jawa", "pihps:gula pasir"},
		{"gula", "pihps:gula pasir"},
		{"beras", "pihps:beras"},
		{"nasi", "pihps:beras"},
	}
	for _, rule := range pihpsRules {
		if strings.Contains(lower, rule.matchKeyword) {
			return rule.pihpsHint, "matched"
		}
	}

	// 3. Cek bahan umum non-PIHPS (Estimasi Pasar Lokal)
	localRules := []struct {
		keyword string
		code    string
	}{
		{"tahu", "local_tahu"},
		{"tempe", "local_tempe"},
		{"udang", "local_udang"},
		{"kambing", "local_kambing"},
		{"ikan", "local_ikan"},
		{"tongkol", "local_ikan"},
		{"bandeng", "local_ikan"},
		{"lele", "local_ikan"},
		{"nila", "local_ikan"},
		{"gurame", "local_ikan"},
		{"teri", "local_ikan"},
		{"kecap", "local_kecap"},
		{"saus tiram", "local_kecap"},
		{"saos tiram", "local_kecap"},
		{"santan", "local_santan"},
		{"kara", "local_santan"},
		{"tomat", "local_tomat"},
		{"wortel", "local_wortel"},
		{"kentang", "local_kentang"},
		{"tepung", "local_tepung"},
		{"maizena", "local_tepung"},
		{"bihun", "local_mie"},
		{"soun", "local_mie"},
		{"mie", "local_mie"},
		{"mi ", "local_mie"},
		{"kangkung", "local_sayur"},
		{"bayam", "local_sayur"},
		{"kol", "local_sayur"},
		{"kubis", "local_sayur"},
		{"sawi", "local_sayur"},
		{"tauge", "local_sayur"},
		{"toge", "local_sayur"},
		{"buncis", "local_sayur"},
		{"kacang panjang", "local_sayur"},
		{"labu", "local_sayur"},
		{"terong", "local_sayur"},
	}
	for _, rule := range localRules {
		if strings.Contains(lower, rule.keyword) {
			return rule.code, "matched"
		}
	}

	return "", "unmatched"
}

func containsWordOrPhrase(text, phrase string) bool {
	if strings.Contains(phrase, " ") {
		return strings.Contains(text, phrase)
	}
	for _, w := range strings.Fields(text) {
		if strings.Trim(w, ",.;:()") == phrase {
			return true
		}
	}
	return false
}

// UnitToKg mengonversi satuan resep ke kilogram agar bisa dikalikan dengan harga per kg.
func UnitToKg(unit, ingredientName string) float64 {
	u := strings.ToLower(strings.TrimSpace(unit))
	name := strings.ToLower(ingredientName)

	switch u {
	case "kg":
		return 1.0
	case "gram", "gr", "g":
		return 0.001
	case "ons":
		return 0.1
	case "liter", "l":
		return 1.0
	case "ml":
		return 0.001
	case "ekor":
		if strings.Contains(name, "udang") {
			return 0.03
		}
		if strings.Contains(name, "ikan") || strings.Contains(name, "lele") || strings.Contains(name, "bandeng") {
			return 0.35
		}
		return 1.0 // ayam
	case "butir":
		if strings.Contains(name, "telur") || strings.Contains(name, "telor") {
			return 0.06
		}
		return 0.01
	case "siung":
		return 0.005
	case "papan":
		return 0.25
	case "kotak", "bungkus", "sachet":
		if strings.Contains(name, "santan") {
			return 0.065
		}
		return 0.15
	case "potong":
		if strings.Contains(name, "ayam") || strings.Contains(name, "daging") {
			return 0.12
		}
		return 0.05
	case "buah":
		if strings.Contains(name, "cabai") || strings.Contains(name, "cabe") || strings.Contains(name, "rawit") || strings.Contains(name, "bawang") {
			return 0.005
		}
		if strings.Contains(name, "tahu") || strings.Contains(name, "tomat") || strings.Contains(name, "wortel") || strings.Contains(name, "kentang") {
			return 0.08
		}
		return 0.05
	case "ikat":
		return 0.2
	case "sdm":
		return 0.015
	case "sdt":
		return 0.005
	case "gelas":
		return 0.2
	case "batang", "lembar", "ruas":
		return 0.01
	case "secukupnya":
		if strings.Contains(name, "minyak") {
			return 0.05
		}
		return 0.015
	default:
		return 0.05
	}
}
