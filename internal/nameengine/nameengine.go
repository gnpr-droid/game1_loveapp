// Package nameengine implements the "name bond" mechanic:
//  1. Find letters common to both names and remove them from both.
//  2. Read the pair three ways:
//     - energy:   weight the remaining letters with a series, reduce the
//     total modulo a prime (97), and map it to opposite nudges on the
//     first two axes (Intimacy/Passion, or Connection/Longing).
//     - affinity: the share of all letters that cancelled out; nudges the
//     first axis (names "made of the same material" feel closer).
//     - balance:  how evenly the leftover letters split between the two
//     names; nudges the Imbalance axis.
//  3. The leftover letter count also drives the names' verdict wheel
//     (classifier.Wheel), which pulls the vector slightly toward the
//     archetype the names chose.
//
// Each source is small and the combined change per dimension is capped
// at ±MaxNudge, so the user's answers always dominate.
package nameengine

import (
	"math"
	"sort"
	"strings"
	"unicode"

	"loveapp/internal/series"
)

// NameResult holds the intermediate steps so the frontend can
// show the user exactly what happened — this is the "reveal" moment.
type NameResult struct {
	Name1         string    `json:"name1"`
	Name2         string    `json:"name2"`
	CommonLetters []string  `json:"common_letters"`
	Remaining1    []string  `json:"remaining1"`
	Remaining2    []string  `json:"remaining2"`
	Weights1      []float64 `json:"weights1"`
	Weights2      []float64 `json:"weights2"`
	TotalWeight   float64   `json:"total_weight"`
	Modulus       int       `json:"modulus"`        // prime the weight is reduced by
	ReducedWeight int       `json:"reduced_weight"` // total_weight mod modulus
	NormalizedSum float64   `json:"normalized_sum"` // 0.0 – 1.0
	IntimacyNudge float64   `json:"intimacy_nudge"` // energy → axis 0
	PassionNudge  float64   `json:"passion_nudge"`  // energy → axis 1
	SeriesUsed    string    `json:"series_used"`

	TotalLetters     int     `json:"total_letters"`
	CancelledLetters int     `json:"cancelled_letters"` // shared letters, counted in both names
	RemainingCount   int     `json:"remaining_count"`   // step size for the verdict wheel
	Affinity         float64 `json:"affinity"`          // cancelled / total, 0–1
	AffinityNudge    float64 `json:"affinity_nudge"`    // → axis 0
	Share1           float64 `json:"share1"`            // name1's share of leftover letters (0.5 if none)
	Imbalance        float64 `json:"imbalance"`         // |share1 − share2|, 0–1
	ImbalanceNudge   float64 `json:"imbalance_nudge"`   // → axis 4
}

const (
	// modulus reduces the total letter weight before it becomes a nudge.
	modulus = 97
	// sourceCap bounds each individual name reading.
	sourceCap = 0.06
	// verdictPull is how far the vector moves toward the names' verdict.
	verdictPull = 0.08
	// MaxNudge caps the combined name effect on any one dimension.
	MaxNudge = 0.15
)

// Analyze processes both names with the given series and returns
// the NameResult including the nudges to apply to the feature vector.
func Analyze(name1, name2 string, s series.SeriesType) NameResult {
	n1 := normalize(name1)
	n2 := normalize(name2)

	// Build frequency maps
	freq1 := letterFreq(n1)
	freq2 := letterFreq(n2)

	// Find common letters (intersection by min frequency)
	common := map[rune]int{}
	for ch, count := range freq1 {
		if count2, ok := freq2[ch]; ok {
			if count < count2 {
				common[ch] = count
			} else {
				common[ch] = count2
			}
		}
	}

	// Remove common letters from each name's rune slice
	rem1 := removeCommon([]rune(n1), common)
	rem2 := removeCommon([]rune(n2), common)

	// Compute weights for remaining letters
	w1 := weighLetters(rem1, s)
	w2 := weighLetters(rem2, s)

	total := sum(w1) + sum(w2)
	remaining := len(rem1) + len(rem2)

	// --- energy ---
	// Reduce modulo a prime so the result spreads evenly over [0,1] for
	// any name length and either series. (A ratio like total/(total+k)
	// saturates near 1 because Fibonacci weights grow exponentially.)
	// Names that cancel out completely are a "perfect mirror" → 1.0.
	reduced := int(total) % modulus
	normalized := float64(reduced) / float64(modulus-1)
	if remaining == 0 {
		normalized = 1.0
	}
	// Above 0.5 pushes axis 0 up and axis 1 down (stable bond),
	// below 0.5 does the inverse (exciting but volatile).
	intimacyNudge := clamp((normalized-0.5)*2*sourceCap, -sourceCap, sourceCap)
	passionNudge := -intimacyNudge

	// --- affinity ---
	// Typical pairs cancel 20–60% of their letters; 40% is neutral.
	totalLetters := len([]rune(n1)) + len([]rune(n2))
	cancelled := totalLetters - remaining
	affinity := 0.0
	if totalLetters > 0 {
		affinity = float64(cancelled) / float64(totalLetters)
	}
	affinityNudge := clamp((affinity-0.4)*0.15, -sourceCap, sourceCap)

	// --- balance ---
	// Counted in letters, not series weight: with Fibonacci one late
	// letter (S, Z…) would make every pair look completely one-sided.
	share1, imbalance := 0.5, 0.0
	if remaining > 0 {
		share1 = float64(len(rem1)) / float64(remaining)
		imbalance = math.Abs(2*share1 - 1)
	}
	// 30% imbalance is neutral; even splits calm the axis, lopsided ones raise it.
	imbalanceNudge := clamp((imbalance-0.3)*0.12, -sourceCap, sourceCap)

	return NameResult{
		Name1:         name1,
		Name2:         name2,
		CommonLetters: runesToStrings(mapKeys(common)),
		Remaining1:    runesToStrings(rem1),
		Remaining2:    runesToStrings(rem2),
		Weights1:      w1,
		Weights2:      w2,
		TotalWeight:   math.Round(total*100) / 100,
		Modulus:       modulus,
		ReducedWeight: reduced,
		NormalizedSum: math.Round(normalized*1000) / 1000,
		IntimacyNudge: round3(intimacyNudge),
		PassionNudge:  round3(passionNudge),
		SeriesUsed:    string(s),

		TotalLetters:     totalLetters,
		CancelledLetters: cancelled,
		RemainingCount:   remaining,
		Affinity:         round3(affinity),
		AffinityNudge:    round3(affinityNudge),
		Share1:           round3(share1),
		Imbalance:        round3(imbalance),
		ImbalanceNudge:   round3(imbalanceNudge),
	}
}

// ApplyNudge adds every name-derived effect to a feature vector: energy,
// affinity and balance, plus a pull toward the names' verdict centroid.
// The combined change per dimension is capped at ±MaxNudge and each
// dimension is clamped to [0, 1].
func ApplyNudge(features [5]float64, nr NameResult, verdict [5]float64) [5]float64 {
	var delta [5]float64
	delta[0] = nr.IntimacyNudge + nr.AffinityNudge
	delta[1] = nr.PassionNudge
	delta[4] = nr.ImbalanceNudge
	for i := range delta {
		delta[i] += verdictPull * (verdict[i] - features[i])
	}

	var result [5]float64
	for i := range result {
		d := clamp(delta[i], -MaxNudge, MaxNudge)
		result[i] = round3(clamp(features[i]+d, 0, 1))
	}
	return result
}

// --- helpers ---

func normalize(name string) string {
	var b strings.Builder
	for _, ch := range strings.ToLower(name) {
		if unicode.IsLetter(ch) {
			b.WriteRune(ch)
		}
	}
	return b.String()
}

func letterFreq(s string) map[rune]int {
	m := map[rune]int{}
	for _, ch := range s {
		m[ch]++
	}
	return m
}

func removeCommon(letters []rune, common map[rune]int) []rune {
	remaining := map[rune]int{}
	for ch, count := range common {
		remaining[ch] = count
	}
	result := []rune{}
	for _, ch := range letters {
		if remaining[ch] > 0 {
			remaining[ch]--
		} else {
			result = append(result, ch)
		}
	}
	return result
}

func weighLetters(letters []rune, s series.SeriesType) []float64 {
	weights := make([]float64, len(letters))
	for i, ch := range letters {
		weights[i] = series.LetterWeight(ch, s)
	}
	return weights
}

func sum(vals []float64) float64 {
	total := 0.0
	for _, v := range vals {
		total += v
	}
	return total
}

func round3(v float64) float64 { return math.Round(v*1000) / 1000 }

func clamp(v, min, max float64) float64 {
	if v < min {
		return min
	}
	if v > max {
		return max
	}
	return v
}

// mapKeys returns the keys sorted, so the same names always list their
// shared letters in the same order (map iteration order is random).
func mapKeys(m map[rune]int) []rune {
	keys := make([]rune, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool { return keys[i] < keys[j] })
	return keys
}

func runesToStrings(runes []rune) []string {
	s := make([]string, len(runes))
	for i, r := range runes {
		s[i] = string(r)
	}
	return s
}
