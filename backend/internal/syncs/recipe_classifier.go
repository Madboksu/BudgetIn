package syncs

import "strings"

type ingredientMatchRule struct {
	keyword  string
	matchKey string
}

var pantryKeywords = []string{
	"air", "garam", "penyedap", "kaldu", "royco", "masako", "micin", "vetsin",
	"daun salam", "daun jeruk", "serai", "sereh", "kunyit", "jahe", "lengkuas", "laos",
	"kemiri", "ketumbar", "merica", "lada", "jeruk nipis", "jeruk limau", "cuka",
	"kayu manis", "cengkeh", "pala", "kapulaga", "jinten", "asam jawa", "terasi",
	"daun kemangi", "daun bawang", "seledri", "daun pandan", "vanili",
}

// nonPIHPSExclusions menolak bahan olahan / komoditas berbeda yang mengandung kata komoditas PIHPS
// agar tidak salah dikaitkan ke harga PIHPS (mis. "minyak wijen" != "minyak goreng").
var nonPIHPSExclusions = []string{
	// Minyak non-minyak goreng
	"minyak wijen", "minyak ikan", "minyak zaitun", "olive oil", "minyak samin",
	"minyak bawang", "minyak cabe", "minyak cabai", "minyak kelapa", "minyak kacang", "minyak truffle",
	// Gula non-gula pasir
	"gula merah", "gula jawa", "gula aren", "gula palem", "gula batu",
	"gula halus", "gula kelapa", "gula cair", "gula diet", "gula bubuk",
	// Beras/tepung non-beras reguler
	"tepung beras", "beras ketan", "beras merah", "beras hitam", "bihun", "cuka beras",
	// Bawang olahan / beda jenis
	"bawang bombay", "bawang bombai", "bawang prei", "bawang daun",
	"bawang goreng", "bawang putih bubuk", "bawang merah bubuk", "bubuk bawang",
	// Cabai olahan / beda jenis
	"saus cabai", "saus cabe", "saos cabai", "saos cabe", "saus sambal", "saos sambal",
	"cabai bubuk", "cabe bubuk", "bubuk cabai", "bubuk cabe", "boncabe", "bon cabe",
	"cabai kering", "cabe kering", "cabai hijau", "cabe hijau",
	// Telur non-telur ayam ras
	"telur puyuh", "telor puyuh", "telur asin", "telor asin",
	"telur bebek", "telor bebek", "telur itik", "telor itik", "telur ikan", "telor ikan",
	// Olahan / bagian non-daging utama sapi & ayam
	"bakso", "sosis", "kornet", "abon", "nugget", "susu",
	"ceker", "ati ampela", "hati ampela", "ampela", "kulit ayam",
	"kikil", "babat", "paru", "tulang",
}

// Urutan penting: lebih spesifik dulu ("telur ayam" harus sebelum "ayam").
var pihpsRules = []ingredientMatchRule{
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
	{"cabai", "pihps:cabai merah"},
	{"cabe", "pihps:cabai merah"},
	{"telur ayam", "pihps:telur ayam"},
	{"telor ayam", "pihps:telur ayam"},
	{"telur", "pihps:telur ayam"},
	{"telor", "pihps:telur ayam"},
	{"daging sapi", "pihps:daging sapi"},
	{"iga sapi", "pihps:daging sapi"},
	{"sandung lamur", "pihps:daging sapi"},
	{"sapi", "pihps:daging sapi"},
	{"ayam", "pihps:daging ayam"},
	{"minyak goreng", "pihps:minyak goreng"},
	{"minyak sayur", "pihps:minyak goreng"},
	{"minyak", "pihps:minyak goreng"},
	{"gula pasir", "pihps:gula pasir"},
	{"gula", "pihps:gula pasir"},
	{"beras", "pihps:beras"},
	{"nasi", "pihps:beras"},
}

// Urutan penting: "tongkol" harus sebelum "kol" agar "ikan tongkol" tidak cocok ke "kol/kubis".
var siskaperbapoRules = []ingredientMatchRule{
	{"tomat", "siskaperbapo:tomat"},
	{"wortel", "siskaperbapo:wortel"},
	{"kentang", "siskaperbapo:kentang"},
	{"tongkol", "siskaperbapo:ikan tongkol"},
	{"kubis", "siskaperbapo:kol/kubis"},
	{"kol", "siskaperbapo:kol/kubis"},
	{"buncis", "siskaperbapo:buncis"},
	{"tepung terigu", "siskaperbapo:tepung terigu"},
	{"terigu", "siskaperbapo:tepung terigu"},
	{"ikan teri", "siskaperbapo:ikan asin teri"},
	{"teri", "siskaperbapo:ikan asin teri"},
	{"bandeng", "siskaperbapo:ikan bandeng"},
	{"kembung", "siskaperbapo:ikan kembung"},
	{"tuna", "siskaperbapo:ikan tuna"},
	{"cakalang", "siskaperbapo:ikan cakalang"},
	{"kacang hijau", "siskaperbapo:kacang hijau"},
	{"kacang tanah", "siskaperbapo:kacang tanah"},
	{"kedelai", "siskaperbapo:kacang kedelai"},
	{"jagung", "siskaperbapo:jagung pipilan"},
	{"singkong", "siskaperbapo:ketela pohon"},
	{"ketela", "siskaperbapo:ketela pohon"},
}

// classifyIngredient mengembalikan (matchKey, status):
// - "pihps:<keyword>" untuk komoditas PIHPS Bank Indonesia
// - "siskaperbapo:<keyword>" untuk komoditas tambahan SISKAPERBAPO Jawa Timur
// - "" + "pantry_staple" untuk bumbu dasar minor (garam, air, daun salam, dll.)
// - "" + "unmatched" untuk bahan di luar komoditas PIHPS & SISKAPERBAPO
func classifyIngredient(rawName string) (string, string) {
	lower := strings.ToLower(rawName)

	for _, kw := range pantryKeywords {
		if containsWordOrPhrase(lower, kw) {
			return "", "pantry_staple"
		}
	}

	for _, excl := range nonPIHPSExclusions {
		if strings.Contains(lower, excl) {
			return "", "unmatched"
		}
	}

	if key, ok := matchIngredientRules(lower, pihpsRules); ok {
		return key, "matched"
	}

	if key, ok := matchIngredientRules(lower, siskaperbapoRules); ok {
		return key, "matched"
	}

	return "", "unmatched"
}

func matchIngredientRules(lower string, rules []ingredientMatchRule) (string, bool) {
	for _, rule := range rules {
		if strings.Contains(lower, rule.keyword) {
			return rule.matchKey, true
		}
	}
	return "", false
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
