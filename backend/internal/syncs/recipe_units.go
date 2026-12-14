package syncs

import (
	"math"
	"strings"
)

// NormalizeUnit memetakan berbagai variasi satuan ke kode kanonik yang seragam
// dengan tabel unit_standards di Neon PostgreSQL:
// kg, g, l, ml, buah, butir, siung, ruas, batang, lembar, ikat, potong, ekor, papan, bungkus, sdm, sdt, gelas, secukupnya.
func NormalizeUnit(rawUnit, ingredientName string) string {
	u := strings.ToLower(strings.TrimSpace(rawUnit))
	name := strings.ToLower(strings.TrimSpace(ingredientName))

	switch u {
	case "kg", "kilogram", "kilo":
		u = "kg"
	case "g", "gr", "gram", "ons":
		u = "g"
	case "l", "lt", "ltr", "liter":
		u = "l"
	case "ml", "mililiter", "cc":
		u = "ml"
	case "buah", "bh", "biji", "bj", "pcs":
		u = "buah"
	case "butir", "btr":
		u = "butir"
	case "siung":
		u = "siung"
	case "ruas", "ruas jari", "jari", "cm":
		u = "ruas"
	case "batang", "btg", "tangkai":
		u = "batang"
	case "lembar", "lbr", "lmbr":
		u = "lembar"
	case "ikat", "ikt":
		u = "ikat"
	case "potong", "ptg", "pot":
		u = "potong"
	case "ekor", "ekr":
		u = "ekor"
	case "papan":
		u = "papan"
	case "bungkus", "bks", "sachet", "sct", "kotak", "pack", "pak":
		u = "bungkus"
	case "sdm", "sendok", "sendok makan":
		u = "sdm"
	case "sdt", "sendok teh":
		u = "sdt"
	case "gelas", "cup":
		u = "gelas"
	case "secukupnya", "secukupnyaa", "seperlunya", "sesuai selera", "sesuai", "sck":
		u = "secukupnya"
	default:
		u = ""
	}

	if name != "" {
		if isRhizomeIngredient(name) && (u == "" || u == "g" || u == "buah" || u == "potong" || u == "ruas") {
			return "ruas"
		}
		if isLeafAromaticIngredient(name) && (u == "" || u == "buah" || u == "potong" || u == "lembar") {
			return "lembar"
		}
		if isStalkAromaticIngredient(name) && (u == "" || u == "buah" || u == "potong" || u == "batang") {
			return "batang"
		}
	}

	if u == "" {
		return "secukupnya"
	}
	return u
}

// NormalizeQuantityAndUnit menormalisasi pasangan (quantity, unit) secara konsisten,
// termasuk konversi ons -> g (x100) serta rimpang (laos/jahe/kunyit/kencur) dari gram/cm -> ruas.
func NormalizeQuantityAndUnit(qty float64, rawUnit, ingredientName string) (float64, string) {
	if qty <= 0 || math.IsNaN(qty) || math.IsInf(qty, 0) {
		qty = 1
	}
	rawLower := strings.ToLower(strings.TrimSpace(rawUnit))
	nameLower := strings.ToLower(strings.TrimSpace(ingredientName))

	if rawLower == "ons" {
		qty = qty * 100
		rawLower = "g"
	}

	if isRhizomeIngredient(nameLower) {
		switch rawLower {
		case "g", "gr", "gram":
			qty = math.Max(0.5, math.Round((qty/15.0)*10)/10)
			return qty, "ruas"
		case "cm":
			qty = math.Max(0.5, math.Round((qty/2.0)*10)/10)
			return qty, "ruas"
		}
	}

	return qty, NormalizeUnit(rawLower, nameLower)
}

func isRhizomeIngredient(lowerName string) bool {
	if strings.Contains(lowerName, "bubuk") || strings.Contains(lowerName, "daun") {
		return false
	}
	for _, kw := range []string{"lengkuas", "laos", "jahe", "kunyit", "kencur", "temulawak"} {
		if strings.Contains(lowerName, kw) {
			return true
		}
	}
	return false
}

func isLeafAromaticIngredient(lowerName string) bool {
	for _, kw := range []string{"daun salam", "daun jeruk", "daun pandan", "daun kunyit"} {
		if strings.Contains(lowerName, kw) {
			return true
		}
	}
	return false
}

func isStalkAromaticIngredient(lowerName string) bool {
	return strings.Contains(lowerName, "serai") || strings.Contains(lowerName, "sereh")
}

// UnitToKg mengonversi satuan resep ke kilogram (atau liter untuk cairan)
// agar bisa dikalikan dengan harga pasar per kg/l.
func UnitToKg(unit, ingredientName string) float64 {
	u := NormalizeUnit(unit, "")
	if strings.EqualFold(strings.TrimSpace(unit), "ons") {
		return 0.1
	}
	name := strings.ToLower(ingredientName)

	switch u {
	case "kg":
		return 1.0
	case "g":
		return 0.001
	case "l":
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
	case "bungkus":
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
	case "ruas":
		return 0.015
	case "batang":
		return 0.015
	case "lembar":
		return 0.002
	case "secukupnya":
		if strings.Contains(name, "minyak") {
			return 0.05
		}
		return 0.015
	default:
		return 0.05
	}
}
