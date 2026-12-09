package favorite

import "testing"

func TestNormalizeServings(t *testing.T) {
	cases := []struct {
		name string
		in   int32
		want int32
	}{
		{name: "zero defaults to 2", in: 0, want: 2},
		{name: "negative defaults to 2", in: -5, want: 2},
		{name: "valid servings preserved", in: 4, want: 4},
		{name: "upper bound clamped to 50", in: 100, want: 50},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := normalizeServings(tc.in); got != tc.want {
				t.Fatalf("normalizeServings(%d) = %d, want %d", tc.in, got, tc.want)
			}
		})
	}
}
