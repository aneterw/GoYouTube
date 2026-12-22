package youtube

import (
	"testing"
)

func TestFormatISODuration(t *testing.T) {
	cases := []struct {
		name string
		iso  string
		want string
	}{
		{"simple seconds", "PT15S", "0:15"},
		{"minutes", "PT5M", "5:00"},
		{"hours minutes seconds", "PT1H2M30S", "1:02:30"},
		{"hours only", "PT2H", "2:00:00"},
		{"days roll into hours", "P1DT1H", "25:00:00"},
		{"empty", "", ""},
		{"garbage", "XX99", ""},
		{"zero", "PT0S", "0:00"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := FormatISODuration(tc.iso); got != tc.want {
				t.Fatalf("FormatISODuration(%q) = %q, want %q", tc.iso, got, tc.want)
			}
		})
	}
}
