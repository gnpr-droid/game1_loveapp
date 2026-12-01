package classifier

import (
	"math"
	"testing"
)

func TestClassify_CompanionateRoommate(t *testing.T) {
	// High intimacy, very low passion, high commitment — matches the Python example
	features := [5]float64{0.85, 0.12, 0.88, 0.82, 0.08}
	result := Classify(features, ModeCouple)
	if result.Name != "Companionate / Roommate" {
		t.Errorf("expected Companionate/Roommate, got %q", result.Name)
	}
}

func TestClassify_CommittedMonogamy(t *testing.T) {
	features := [5]float64{0.9, 0.85, 0.9, 0.92, 0.05}
	result := Classify(features, ModeCouple)
	if result.Name != "Committed Monogamy" {
		t.Errorf("expected Committed Monogamy, got %q", result.Name)
	}
}

func TestClassify_Breakdown(t *testing.T) {
	features := [5]float64{0.15, 0.18, 0.35, 0.08, 0.85}
	result := Classify(features, ModeCouple)
	if result.Name != "Breakdown / Strained" {
		t.Errorf("expected Breakdown/Strained, got %q", result.Name)
	}
}

func TestClassify_ConfidenceSumsToOne(t *testing.T) {
	features := [5]float64{0.5, 0.5, 0.5, 0.5, 0.5}
	result := Classify(features, ModeCouple)
	total := 0.0
	for _, s := range result.AllScores {
		total += s.Confidence
	}
	if math.Abs(total-1.0) > 0.01 {
		t.Errorf("confidence scores should sum to ~1.0, got %.4f", total)
	}
}

func TestClassify_AllPhasesPresent(t *testing.T) {
	features := [5]float64{0.5, 0.5, 0.5, 0.5, 0.5}
	result := Classify(features, ModeCouple)
	if len(result.AllScores) != 5 {
		t.Errorf("expected 5 phases in AllScores, got %d", len(result.AllScores))
	}
}

func TestClassify_ConfidenceRange(t *testing.T) {
	features := [5]float64{0.7, 0.6, 0.8, 0.7, 0.1}
	result := Classify(features, ModeCouple)
	if result.Confidence < 0 || result.Confidence > 1 {
		t.Errorf("confidence %.3f out of [0,1]", result.Confidence)
	}
}

func TestClassify_CrushArchetypes(t *testing.T) {
	cases := []struct {
		features [5]float64
		want     string
	}{
		{[5]float64{0.9, 0.15, 0.5, 0.85, 0.05}, "Kindred Spirits"},
		{[5]float64{0.85, 0.85, 0.75, 0.85, 0.15}, "Mutual Spark"},
		{[5]float64{0.8, 0.85, 0.05, 0.7, 0.3}, "Star-Crossed"},
		{[5]float64{0.7, 0.95, 0.4, 0.2, 0.95}, "Unrequited Devotion"},
		{[5]float64{0.1, 0.9, 0.3, 0.3, 0.6}, "Daydream Infatuation"},
	}
	for _, c := range cases {
		if got := Classify(c.features, ModeCrush).Name; got != c.want {
			t.Errorf("crush %v: expected %q, got %q", c.features, c.want, got)
		}
	}
}

func TestClassify_UnknownModeFallsBackToCouple(t *testing.T) {
	result := Classify([5]float64{0.85, 0.12, 0.88, 0.82, 0.08}, "nonsense")
	if result.Mode != ModeCouple || result.Name != "Companionate / Roommate" {
		t.Errorf("expected couple fallback, got mode %q phase %q", result.Mode, result.Name)
	}
}

func TestClassify_DriversExplainWinner(t *testing.T) {
	// Low passion is what separates Companionate from its neighbours
	result := Classify([5]float64{0.85, 0.12, 0.88, 0.82, 0.08}, ModeCouple)
	if len(result.Drivers) != 5 {
		t.Fatalf("expected 5 drivers, got %d", len(result.Drivers))
	}
	if result.Drivers[0].Dimension != 1 {
		t.Errorf("expected passion (1) as top driver, got %d", result.Drivers[0].Dimension)
	}
	if result.Centroid != [5]float64{0.8, 0.1, 0.9, 0.8, 0.1} {
		t.Errorf("unexpected centroid %v", result.Centroid)
	}
}

func TestWheel_GraceCarlos(t *testing.T) {
	// 5 letters left: crosses out ⛈️, 🌀, 🌿, 🏡 → 💍 survives
	v := Wheel(5, ModeCouple)
	want := []string{"Breakdown / Strained", "Situationship / Casual", "Ethical Non-Monogamy", "Companionate / Roommate"}
	if v.Name != "Committed Monogamy" {
		t.Errorf("expected Committed Monogamy, got %q", v.Name)
	}
	for i, name := range want {
		if v.Eliminated[i] != name {
			t.Errorf("elimination %d: expected %q, got %q", i, name, v.Eliminated[i])
		}
	}
}

func TestWheel_EveryArchetypeReachable(t *testing.T) {
	for _, mode := range []Mode{ModeCouple, ModeCrush} {
		seen := map[string]int{}
		for count := 1; count <= 20; count++ {
			v := Wheel(count, mode)
			if len(v.Eliminated) != 4 {
				t.Fatalf("%s count %d: expected 4 eliminations, got %d", mode, count, len(v.Eliminated))
			}
			seen[v.Name]++
		}
		if len(seen) != 5 {
			t.Errorf("%s: only %d archetypes reachable for counts 1–20: %v", mode, len(seen), seen)
		}
		t.Logf("%s survivors for counts 1–20: %v", mode, seen)
	}
}

func TestWheel_PerfectMirror(t *testing.T) {
	if v := Wheel(0, ModeCrush); v.Name != "Mutual Spark" || len(v.Eliminated) != 4 {
		t.Errorf("expected Mutual Spark with 4 eliminations, got %q / %d", v.Name, len(v.Eliminated))
	}
}
