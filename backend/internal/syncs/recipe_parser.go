package syncs

import (
	"regexp"
	"strconv"
	"strings"
)

type ParsedIngredient struct {
	RawName     string
	Quantity    float64
	Unit        string
	MatchKey    string // keyword/code untuk dicocokkan dengan master ingredients PIHPS
	MatchStatus string // "matched", "pantry_staple", "unmatched"
}

var knownUnits = map[string]string{
	"kg":          "kg",
	"kilogram":    "kg",
	"kilo":        "kg",
	"gr":          "g",
	"g":           "g",
	"gram":        "g",
	"ons":         "ons",
	"l":           "l",
	"lt":          "l",
	"ltr":         "l",
	"liter":       "l",
	"ml":          "ml",
	"mililiter":   "ml",
	"cc":          "ml",
	"ekor":        "ekor",
	"ekr":         "ekor",
	"butir":       "butir",
	"btr":         "butir",
	"siung":       "siung",
	"buah":        "buah",
	"bh":          "buah",
	"biji":        "buah",
	"bj":          "buah",
	"potong":      "potong",
	"ptg":         "potong",
	"pot":         "potong",
	"papan":       "papan",
	"kotak":       "bungkus",
	"bungkus":     "bungkus",
	"bks":         "bungkus",
	"pack":        "bungkus",
	"pak":         "bungkus",
	"sachet":      "bungkus",
	"sct":         "bungkus",
	"ikat":        "ikat",
	"batang":      "batang",
	"btg":         "batang",
	"tangkai":     "batang",
	"lembar":      "lembar",
	"lbr":         "lembar",
	"lmbr":        "lembar",
	"ruas":        "ruas",
	"jari":        "ruas",
	"cm":          "cm",
	"sdm":         "sdm",
	"sendok":      "sdm",
	"sdt":         "sdt",
	"gelas":       "gelas",
	"cup":         "gelas",
	"secukupnya":  "secukupnya",
	"secukupnyaa": "secukupnya",
	"seperlunya":  "secukupnya",
	"sesuai":      "secukupnya",
	"sck":         "secukupnya",
}

var (
	parenRegex         = regexp.MustCompile(`\([^)]*\)`)
	multiSpaceRegex    = regexp.MustCompile(`\s+`)
	numUnitSplitRegex  = regexp.MustCompile(`(\d)([a-zA-Z]+)`)
	prepClauseRegex    = regexp.MustCompile(`(?i)[,;].*$|\.\s+.*$`)
	trailingPrepRegex  = regexp.MustCompile(`(?i)\s+(?:yang\s+(?:sudah|telah)\s+.*|(?:di)?kocok\s+lepas|kocok|(?:di)?iris\s+(?:tipis(?:-tipis)?|halus|serong(?:\s+tipis)?|kasar|kotak|rajang)|diiris|iris|(?:di)?cincang(?:\s+(?:halus|kasar))?|(?:di)?memarkan|(?:di)?geprek|(?:di)?keprek|(?:di)?haluskan|(?:di)?parut|(?:di)?rebus|potong(?:\s+(?:dadu|kotak|bulat|kasar|tipis|kecil|\d+)|-potong|2)|belah(?:\s+(?:\d+|dua))?|cuci\s+bersih|bersihkan|ambil\s+air\s*nya|uk(?:uran)?\.?\s*(?:sedang|besar|kecil)|untuk\s+(?:menumis|menggoreng|merebus|celupan|taburan|olesan))$`)
)

// ParseIngredientsField memecah string kolom Ingredients dari Indonesian_Food_Recipes.csv
// (dipisahkan dengan "--") menjadi daftar bahan terstruktur.
func ParseIngredientsField(rawField string) []ParsedIngredient {
	parts := strings.Split(rawField, "--")
	out := make([]ParsedIngredient, 0, len(parts))

	for _, part := range parts {
		trimmedPart := strings.TrimSpace(part)
		if trimmedPart == "" || strings.HasSuffix(trimmedPart, ":") {
			continue
		}

		clean := strings.TrimSpace(parenRegex.ReplaceAllString(trimmedPart, " "))
		clean = numUnitSplitRegex.ReplaceAllString(clean, "$1 $2")
		clean = multiSpaceRegex.ReplaceAllString(clean, " ")
		if clean == "" || strings.HasSuffix(clean, ":") {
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
			// Tangani frasa dua kata seperti "ruas jari"
			if norm == "ruas" && idx < len(tokens) {
				nextTok := strings.ToLower(strings.Trim(tokens[idx], ".,"))
				if nextTok == "jari" {
					idx++
				}
			}
		}
	}

	name := strings.TrimSpace(strings.Join(tokens[idx:], " "))
	if name == "" && hasQty {
		return 0, "", ""
	}
	if name == "" {
		name = line
	}

	// Bersihkan kata "secukupnya" di akhir nama (mis. "Garam secukupnya", "Garam sck")
	lowerName := strings.ToLower(name)
	for _, suffix := range []string{" secukupnyaa", " secukupnya", " seperlunya", " sesuai selera", " sck"} {
		if strings.HasSuffix(lowerName, suffix) {
			name = strings.TrimSpace(name[:len(name)-len(suffix)])
			if !hasQty {
				unit = "secukupnya"
			}
			break
		}
	}

	name = cleanIngredientName(name)
	if name == "" {
		return 0, "", ""
	}

	qty, unit = NormalizeQuantityAndUnit(qty, unit, name)
	return qty, unit, name
}

func cleanIngredientName(raw string) string {
	s := strings.TrimSpace(raw)
	s = prepClauseRegex.ReplaceAllString(s, "")
	for {
		next := strings.TrimSpace(trailingPrepRegex.ReplaceAllString(s, ""))
		if next == s {
			break
		}
		s = next
	}
	s = strings.Trim(s, " \t\r\n\"'.,;:-")
	return multiSpaceRegex.ReplaceAllString(s, " ")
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
