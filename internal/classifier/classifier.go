// Package classifier implements the relationship phase classifier.
// It uses weighted Euclidean distance to five archetypal centroids,
// with softmax-derived confidence scores.
//
// There are two modes, each with its own five dimensions (all 0.0–1.0)
// and archetypes:
//
//	couple — people who are in a relationship
//	  [0] I  – Intimacy        (emotional closeness, vulnerability)
//	  [1] P  – Passion         (physical attraction, excitement)
//	  [2] C  – Commitment      (long-term intent, loyalty)
//	  [3] G  – Gottman ratio   (positive:negative interactions, 1.0 = healthy 5:1)
//	  [4] A  – Asymmetry       (imbalance in effort/feelings, 0=balanced)
//
//	crush — a connection that isn't (or may never be) a relationship
//	  [0] Connection   (feeling understood; Sternberg's intimacy)
//	  [1] Longing      (how much they're on your mind; Tennov's limerence)
//	  [2] Possibility  (whether circumstances leave a real path open)
//	  [3] Signals      (how much interest they show back)
//	  [4] Imbalance    (how one-sided the feelings are, 0=mutual)
package classifier

import (
	"math"
	"sort"
)

// Mode selects which set of dimensions and archetypes to use.
type Mode string

const (
	ModeCouple Mode = "couple"
	ModeCrush  Mode = "crush"
)

// Phase represents a classified relationship archetype.
type Phase struct {
	Name       string       `json:"name"`
	Confidence float64      `json:"confidence"` // softmax probability 0–1
	Distance   float64      `json:"distance"`   // raw weighted distance
	AllScores  []PhaseScore `json:"all_scores"` // ranked list
	Emoji      string       `json:"emoji"`
	Summary    string       `json:"summary"`
	Basis      string       `json:"basis"`    // research grounding for this archetype
	Centroid   [5]float64   `json:"centroid"` // the archetype's typical profile
	Drivers    []Driver     `json:"drivers"`  // why it beat the runner-up, strongest first
	Mode       Mode         `json:"mode"`
}

// PhaseScore holds the distance and confidence for one archetype.
type PhaseScore struct {
	Name       string     `json:"name"`
	Distance   float64    `json:"distance"`
	Confidence float64    `json:"confidence"`
	Emoji      string     `json:"emoji"`
	Centroid   [5]float64 `json:"centroid"`
}

// Driver measures how much one dimension pulled the result toward the
// winner rather than the runner-up. Positive = favoured the winner.
type Driver struct {
	Dimension int     `json:"dimension"`
	Impact    float64 `json:"impact"`
}

// centroid defines an archetype's ideal feature vector.
type centroid struct {
	name    string
	emoji   string
	summary string
	basis   string
	values  [5]float64
}

type model struct {
	// weights controls how much each dimension contributes to the distance.
	weights    [5]float64
	archetypes []centroid
}

var models = map[Mode]model{
	ModeCouple: {
		// Commitment and Gottman ratio are the strongest predictors;
		// Asymmetry is a modifier; Passion is volatile so weighted lower.
		weights: [5]float64{0.25, 0.18, 0.28, 0.22, 0.07},
		archetypes: []centroid{
			{
				name:    "Situationship / Casual",
				emoji:   "🌀",
				summary: "High spark, low structure. Fun but undefined.",
				basis:   "Passion without commitment, which Sternberg (1986) calls “infatuated love”.",
				values:  [5]float64{0.3, 0.8, 0.0, 0.7, 0.4},
			},
			{
				name:    "Committed Monogamy",
				emoji:   "💍",
				summary: "Deep bond, shared future, mutual investment.",
				basis:   "Intimacy, passion and commitment all high: Sternberg’s (1986) “consummate love”.",
				values:  [5]float64{0.9, 0.8, 0.9, 0.9, 0.1},
			},
			{
				name:    "Ethical Non-Monogamy",
				emoji:   "🌿",
				summary: "High honesty, multiple connections, intentional structure.",
				basis:   "Strong intimacy and commitment with consensual openness (Conley et al., 2013).",
				values:  [5]float64{0.8, 0.7, 0.8, 0.8, 0.2},
			},
			{
				name:    "Companionate / Roommate",
				emoji:   "🏡",
				summary: "Strong partnership, deep comfort, passion has cooled.",
				basis:   "Intimacy and commitment without passion: Sternberg’s (1986) “companionate love”.",
				values:  [5]float64{0.8, 0.1, 0.9, 0.8, 0.1},
			},
			{
				name:    "Breakdown / Strained",
				emoji:   "⛈️",
				summary: "Friction dominates. Needs attention or honest ending.",
				basis:   "Negativity outweighing positivity, which Gottman (1994) found predicts separation.",
				values:  [5]float64{0.2, 0.2, 0.4, 0.1, 0.8},
			},
		},
	},
	ModeCrush: {
		// Signals and imbalance tell mutual from one-sided; longing is
		// high in almost every crush so it separates the least.
		weights: [5]float64{0.22, 0.13, 0.2, 0.27, 0.18},
		archetypes: []centroid{
			{
				name:    "Kindred Spirits",
				emoji:   "🤝",
				summary: "A rare, easy closeness. Whatever it becomes, this bond is real.",
				basis:   "Intimacy without passion or commitment: Sternberg’s (1986) “liking”, the root of deep friendship.",
				values:  [5]float64{0.9, 0.2, 0.4, 0.8, 0.1},
			},
			{
				name:    "Mutual Spark",
				emoji:   "✨",
				summary: "The feeling seems to flow both ways. Something is there.",
				basis:   "Intimacy plus passion (Sternberg’s “romantic love”) with reciprocal signals; we tend to like those who like us (Backman & Secord, 1959).",
				values:  [5]float64{0.8, 0.8, 0.7, 0.8, 0.2},
			},
			{
				name:    "Star-Crossed",
				emoji:   "🌙",
				summary: "Real connection, real feeling, but life stands in the way for now.",
				basis:   "Romantic love (Sternberg, 1986) without a realistic path to commitment.",
				values:  [5]float64{0.8, 0.8, 0.1, 0.7, 0.3},
			},
			{
				name:    "Unrequited Devotion",
				emoji:   "🥀",
				summary: "You give more than you get back. Your heart deserves the same care.",
				basis:   "One-sided love, which Baumeister, Wotman & Stillwell (1993) found is painful on both sides.",
				values:  [5]float64{0.7, 0.9, 0.4, 0.3, 0.9},
			},
			{
				name:    "Daydream Infatuation",
				emoji:   "☁️",
				summary: "Longing from a distance. You love who they might be, more than who you know.",
				basis:   "Passion without intimacy: Sternberg’s “infatuated love”, close to what Tennov (1979) called limerence.",
				values:  [5]float64{0.2, 0.9, 0.3, 0.3, 0.6},
			},
		},
	},
}

// Classify takes a 5-dimensional feature vector and returns the predicted
// phase for the given mode, with confidence scores for all archetypes.
// Unknown modes fall back to couple.
func Classify(features [5]float64, mode Mode) Phase {
	m, ok := models[mode]
	if !ok {
		mode = ModeCouple
		m = models[mode]
	}

	scores := make([]PhaseScore, len(m.archetypes))
	for i, arch := range m.archetypes {
		d := weightedEuclidean(features, arch.values, m.weights)
		scores[i] = PhaseScore{
			Name:     arch.name,
			Distance: math.Round(d*1000) / 1000,
			Emoji:    arch.emoji,
			Centroid: arch.values,
		}
	}

	// Softmax over negative distances (closer = higher confidence)
	confidences := softmaxDistances(scores)
	for i := range scores {
		scores[i].Confidence = math.Round(confidences[i]*1000) / 1000
	}

	// Sort by confidence descending
	sort.SliceStable(scores, func(i, j int) bool {
		return scores[i].Confidence > scores[j].Confidence
	})

	best := scores[0]
	var arch centroid
	for _, a := range m.archetypes {
		if a.name == best.Name {
			arch = a
			break
		}
	}

	return Phase{
		Name:       best.Name,
		Confidence: best.Confidence,
		Distance:   best.Distance,
		Emoji:      best.Emoji,
		Summary:    arch.summary,
		Basis:      arch.basis,
		Centroid:   arch.values,
		Drivers:    drivers(features, best.Centroid, scores[1].Centroid, m.weights),
		AllScores:  scores,
		Mode:       mode,
	}
}

// drivers ranks dimensions by how much they favoured the winner over the
// runner-up: weighted squared distance to the runner-up minus to the winner.
func drivers(x, winner, runnerUp, weights [5]float64) []Driver {
	out := make([]Driver, 5)
	for i := 0; i < 5; i++ {
		dw := x[i] - winner[i]
		dr := x[i] - runnerUp[i]
		impact := weights[i] * (dr*dr - dw*dw)
		out[i] = Driver{Dimension: i, Impact: math.Round(impact*10000) / 10000}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].Impact > out[j].Impact })
	return out
}

// weightedEuclidean computes the weighted Euclidean distance
// between a feature vector and a centroid.
func weightedEuclidean(a, b, weights [5]float64) float64 {
	sum := 0.0
	for i := 0; i < 5; i++ {
		diff := a[i] - b[i]
		sum += weights[i] * diff * diff
	}
	return math.Sqrt(sum)
}

// softmaxDistances converts distances to probabilities.
// We negate distances so shorter distance → higher logit.
func softmaxDistances(scores []PhaseScore) []float64 {
	logits := make([]float64, len(scores))
	// Scale factor: larger = more decisive winner
	scale := 5.0
	for i, s := range scores {
		logits[i] = -s.Distance * scale
	}

	maxLogit := logits[0]
	for _, v := range logits {
		if v > maxLogit {
			maxLogit = v
		}
	}

	exps := make([]float64, len(logits))
	total := 0.0
	for i, v := range logits {
		exps[i] = math.Exp(v - maxLogit)
		total += exps[i]
	}

	probs := make([]float64, len(exps))
	for i, v := range exps {
		probs[i] = v / total
	}
	return probs
}

// Verdict is the names' own answer: a FLAMES-style elimination wheel over
// the mode's archetypes, counting by the number of letters left after the
// shared ones cancel.
type Verdict struct {
	Name       string     `json:"name"`
	Emoji      string     `json:"emoji"`
	Count      int        `json:"count"`      // letters left = step size around the wheel
	Wheel      []string   `json:"wheel"`      // archetype names in wheel order
	Eliminated []string   `json:"eliminated"` // in the order they were crossed out
	Centroid   [5]float64 `json:"centroid"`
}

// Wheel runs the elimination: starting at the first archetype, count
// `count` places (the current one included), cross that archetype out,
// and continue from the next until one remains. A count of 0 (names that
// cancel completely) is a "perfect mirror" and lands on the second
// archetype, the most hopeful one in both modes.
func Wheel(count int, mode Mode) Verdict {
	m, ok := models[mode]
	if !ok {
		m = models[ModeCouple]
	}

	wheel := make([]string, len(m.archetypes))
	for i, a := range m.archetypes {
		wheel[i] = a.name
	}

	alive := make([]int, len(m.archetypes))
	for i := range alive {
		alive[i] = i
	}
	var eliminated []string

	if count <= 0 {
		for _, i := range alive {
			if i != 1 {
				eliminated = append(eliminated, m.archetypes[i].name)
			}
		}
		alive = []int{1}
	}

	pos := 0
	for len(alive) > 1 {
		pos = (pos + count - 1) % len(alive)
		eliminated = append(eliminated, m.archetypes[alive[pos]].name)
		alive = append(alive[:pos], alive[pos+1:]...)
		if pos == len(alive) {
			pos = 0
		}
	}

	win := m.archetypes[alive[0]]
	return Verdict{
		Name:       win.name,
		Emoji:      win.emoji,
		Count:      count,
		Wheel:      wheel,
		Eliminated: eliminated,
		Centroid:   win.values,
	}
}
