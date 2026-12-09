package syncs

import "testing"

const sampleSiskaperbapoHTML = `
<html>
<body>
<table class="table table-bordered table-striped table-condensed table-hover">
  <tr>
    <th>No</th>
    <th>Lokasi</th>
    <th class="right">2026-12-08</th>
    <th class="right">2026-12-09</th>
  </tr>
  <tr>
    <td style="font-weight: bold">#</td>
    <td style="font-weight: bold">Propinsi Jawa Timur</td>
    <td class="right">11.382</td>
    <td class="right">11.392</td>
  </tr>
  <tr>
    <td style="font-weight: bold">1</td>
    <td style="font-weight: bold">Kota Surabaya</td>
    <td class="right">-</td>
    <td class="right">-</td>
  </tr>
  <tr>
    <td>1.1</td>
    <td>Pasar Genteng</td>
    <td class="right">10.000</td>
    <td class="right">12.000</td>
  </tr>
  <tr>
    <td>1.2</td>
    <td>Pasar Keputran</td>
    <td class="right">11.000</td>
    <td class="right">14.000</td>
  </tr>
  <tr>
    <td style="font-weight: bold">2</td>
    <td style="font-weight: bold">Kabupaten Jember</td>
    <td class="right">9.500</td>
    <td class="right">-</td>
  </tr>
  <tr>
    <td>2.1</td>
    <td>Pasar Tanjung</td>
    <td class="right">9.500</td>
    <td class="right">10.000</td>
  </tr>
</table>
</body>
</html>
`

func TestParseSiskaperbapoHTML(t *testing.T) {
	comm := SiskaperbapoCommodity{ID: "46", Name: "Tomat", Unit: "kg", Category: "Sayuran"}
	parsed, err := ParseSiskaperbapoHTML(sampleSiskaperbapoHTML, comm)
	if err != nil {
		t.Fatalf("ParseSiskaperbapoHTML returned error: %v", err)
	}

	if len(parsed.Dates) != 2 || parsed.Dates[0] != "2026-12-08" || parsed.Dates[1] != "2026-12-09" {
		t.Fatalf("unexpected dates: %+v", parsed.Dates)
	}

	if len(parsed.Regions) != 3 {
		t.Fatalf("expected 3 regions (provinsi + 2 kab/kota), got %d", len(parsed.Regions))
	}

	prov := parsed.Regions[0]
	if prov.RegionLevel != "provinsi" || prov.RegionName != "Jawa Timur" {
		t.Fatalf("unexpected province region: %+v", prov)
	}
	if prov.Prices["2026-12-09"] != 11392 {
		t.Fatalf("expected province price 11392, got %d", prov.Prices["2026-12-09"])
	}

	sby := parsed.Regions[1]
	if sby.RegionName != "Kota Surabaya" || sby.RegionLevel != "kabupaten_kota" {
		t.Fatalf("unexpected Surabaya region: %+v", sby)
	}
	if sby.Prices["2026-12-08"] != 10500 || sby.Prices["2026-12-09"] != 13000 {
		t.Fatalf("expected Surabaya market averages 10500/13000, got %+v", sby.Prices)
	}

	jember := parsed.Regions[2]
	if jember.Prices["2026-12-08"] != 9500 || jember.Prices["2026-12-09"] != 10000 {
		t.Fatalf("expected Jember prices 9500/10000, got %+v", jember.Prices)
	}
}

func TestNormalizeJatimRegionKey(t *testing.T) {
	if a, b := normalizeJatimRegionKey("kabupaten_kota", "Kabupaten Jember"), normalizeJatimRegionKey("kabupaten_kota", "Kab. Jember"); a != b {
		t.Fatalf("expected matching keys for Kabupaten vs Kab., got %q vs %q", a, b)
	}
	if a, b := normalizeJatimRegionKey("provinsi", "Propinsi Jawa Timur"), normalizeJatimRegionKey("provinsi", "Jawa Timur"); a != b {
		t.Fatalf("expected matching keys for Propinsi vs Jawa Timur, got %q vs %q", a, b)
	}
	if got := canonicalJatimRegionName("kabupaten_kota", "Kabupaten Malang"); got != "Kab. Malang" {
		t.Fatalf("expected Kab. Malang, got %q", got)
	}
}

func TestParseIngredientsField_SiskaperbapoMatches(t *testing.T) {
	parsed := ParseIngredientsField("2 buah tomat merah--100 gr wortel--250 gr tepung terigu--2 ekor ikan bandeng")
	if len(parsed) != 4 {
		t.Fatalf("expected 4 parsed ingredients, got %d", len(parsed))
	}
	expected := []string{
		"siskaperbapo:tomat",
		"siskaperbapo:wortel",
		"siskaperbapo:tepung terigu",
		"siskaperbapo:ikan bandeng",
	}
	for i, want := range expected {
		if parsed[i].MatchStatus != "matched" || parsed[i].MatchKey != want {
			t.Fatalf("item %d: got (%s, %s), want (matched, %s)", i, parsed[i].MatchStatus, parsed[i].MatchKey, want)
		}
	}
}
