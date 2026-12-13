package syncs

import "strings"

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
	case "batang", "lembar", "ruas", "cm":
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
