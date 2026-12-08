package priceobservation

import (
	"math"
	"testing"
)

func TestFloatNumericRoundTrip(t *testing.T) {
	tests := []struct {
		name     string
		val      float64
		decimals int
	}{
		{"rupiah integer", 15150, 2},
		{"quantity decimal", 1.25, 3},
		{"zero", 0, 2},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			num, err := floatToNumeric(tc.val, tc.decimals)
			if err != nil {
				t.Fatalf("floatToNumeric(%v) error: %v", tc.val, err)
			}
			got := numericToFloat(num)
			if math.Abs(got-tc.val) > 1e-6 {
				t.Fatalf("expected %v, got %v", tc.val, got)
			}
		})
	}
}

func TestFloatToNumeric_RejectsInvalid(t *testing.T) {
	if _, err := floatToNumeric(math.NaN(), 2); err == nil {
		t.Fatal("expected error for NaN")
	}
	if _, err := floatToNumeric(math.Inf(1), 2); err == nil {
		t.Fatal("expected error for +Inf")
	}
}
