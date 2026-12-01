package nameengine

import (
	"testing"

	"loveapp/internal/series"
)

func TestAnalyze_CommonLetters(t *testing.T) {
	// "Anna" and "Ana" share: a(x2), n(x1) — after normalization
	// anna = a,n,n,a  |  ana = a,n,a
	// common = a(x2), n(x1)
	// remaining1 = [n]  remaining2 = []
	result := Analyze("Anna", "Ana", series.FibonacciSeries)

	if len(result.CommonLetters) == 0 {
		t.Error("expected common letters between Anna and Ana")
	}
}

func TestAnalyze_NoCommonLetters(t *testing.T) {
	// "Bbb" and "Ccc" share nothing
	result := Analyze("Bbb", "Ccc", series.FibonacciSeries)
	if len(result.CommonLetters) != 0 {
		t.Errorf("expected no common letters, got %v", result.CommonLetters)
	}
	// All letters should remain
	if len(result.Remaining1) != 3 {
		t.Errorf("expected 3 remaining in name1, got %d", len(result.Remaining1))
	}
}

func TestAnalyze_NudgeRange(t *testing.T) {
	result := Analyze("Grace", "Carlos", series.FibonacciSeries)
	if result.IntimacyNudge < -0.15 || result.IntimacyNudge > 0.15 {
		t.Errorf("IntimacyNudge %.3f out of range [-0.15, 0.15]", result.IntimacyNudge)
	}
	if result.PassionNudge < -0.15 || result.PassionNudge > 0.15 {
		t.Errorf("PassionNudge %.3f out of range [-0.15, 0.15]", result.PassionNudge)
	}
	// Nudges should be opposite in sign
	if (result.IntimacyNudge > 0) == (result.PassionNudge > 0) {
		t.Error("IntimacyNudge and PassionNudge should have opposite signs")
	}
}

func TestApplyNudge_Clamped(t *testing.T) {
	// Start at extremes — nudge should not push beyond [0,1]
	result := Analyze("Zzz", "Aaa", series.PrimeSeries)
	features := [5]float64{0.99, 0.01, 0.5, 0.5, 0.5}
	nudged := ApplyNudge(features, result, [5]float64{1, 0, 1, 1, 1})
	for i, v := range nudged {
		if v < 0 || v > 1 {
			t.Errorf("feature[%d] = %.3f after nudge — out of [0,1]", i, v)
		}
	}
}

func TestAnalyze_CaseInsensitive(t *testing.T) {
	r1 := Analyze("GRACE", "CARLOS", series.FibonacciSeries)
	r2 := Analyze("grace", "carlos", series.FibonacciSeries)
	if r1.TotalWeight != r2.TotalWeight {
		t.Errorf("case should not affect weight: %.2f vs %.2f", r1.TotalWeight, r2.TotalWeight)
	}
}

func TestAnalyze_NudgeGoesBothWays(t *testing.T) {
	// The old total/(total+200) scaling pushed nearly every pair the same
	// direction. The prime reduction must produce both signs.
	pairs := [][2]string{
		{"Grace", "Carlos"}, {"Maria", "Juan"}, {"Sofia", "Mateo"},
		{"Emma", "Liam"}, {"Lucia", "Diego"}, {"Ana", "Pedro"},
		{"Valentina", "Santiago"}, {"Camila", "Andres"},
	}
	for _, s := range []series.SeriesType{series.FibonacciSeries, series.PrimeSeries} {
		pos, neg := 0, 0
		for _, p := range pairs {
			r := Analyze(p[0], p[1], s)
			if r.IntimacyNudge > 0 {
				pos++
			} else if r.IntimacyNudge < 0 {
				neg++
			}
		}
		if pos == 0 || neg == 0 {
			t.Errorf("%s: expected nudges in both directions, got %d positive / %d negative", s, pos, neg)
		}
	}
}

func TestAnalyze_ReducedWeight(t *testing.T) {
	r := Analyze("Grace", "Carlos", series.FibonacciSeries)
	if r.Modulus != 97 || r.ReducedWeight != int(r.TotalWeight)%97 {
		t.Errorf("expected %v mod 97, got %d (modulus %d)", r.TotalWeight, r.ReducedWeight, r.Modulus)
	}
}

func TestAnalyze_PerfectMirror(t *testing.T) {
	// Every letter cancels → maximum stabilising nudge
	r := Analyze("Amor", "Roma", series.FibonacciSeries)
	if r.NormalizedSum != 1.0 || r.IntimacyNudge != sourceCap || r.Affinity != 1 || r.RemainingCount != 0 {
		t.Errorf("expected perfect mirror, got energy %.3f (%+.3f), affinity %.3f, remaining %d",
			r.NormalizedSum, r.IntimacyNudge, r.Affinity, r.RemainingCount)
	}
}

func TestAnalyze_AffinityAndBalance(t *testing.T) {
	// Grace + Carlos: a, c, r cancel in both → 6 of 11 letters.
	// Left: g, e (2) vs l, o, s (3) → 40 / 60 split.
	r := Analyze("Grace", "Carlos", series.FibonacciSeries)
	if r.TotalLetters != 11 || r.CancelledLetters != 6 || r.RemainingCount != 5 {
		t.Fatalf("letters: total %d cancelled %d remaining %d", r.TotalLetters, r.CancelledLetters, r.RemainingCount)
	}
	if r.Affinity != 0.545 || r.AffinityNudge <= 0 {
		t.Errorf("expected affinity 0.545 with a positive nudge, got %.3f (%+.3f)", r.Affinity, r.AffinityNudge)
	}
	if r.Share1 != 0.4 || r.Imbalance != 0.2 || r.ImbalanceNudge >= 0 {
		t.Errorf("expected 40/60 split calming imbalance, got share1 %.3f imbalance %.3f (%+.3f)",
			r.Share1, r.Imbalance, r.ImbalanceNudge)
	}
}

func TestApplyNudge_CombinedCap(t *testing.T) {
	// Every source pushing axis 0 up at once must still stay within MaxNudge.
	nr := NameResult{IntimacyNudge: sourceCap, AffinityNudge: sourceCap}
	nudged := ApplyNudge([5]float64{0, 0.5, 0.5, 0.5, 0.5}, nr, [5]float64{1, 0.5, 0.5, 0.5, 0.5})
	if nudged[0] > MaxNudge+1e-9 {
		t.Errorf("axis 0 moved %.3f, more than MaxNudge %.2f", nudged[0], MaxNudge)
	}
}
