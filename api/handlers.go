// Package api defines the HTTP handlers for the loveapp backend.
package api

import (
	"encoding/json"
	"log"
	"math/rand"
	"net/http"
	"strings"

	"loveapp/internal/classifier"
	claudeclient "loveapp/internal/claude"
	"loveapp/internal/nameengine"
	"loveapp/internal/series"
)

// AnalyzeRequest is the JSON body sent by the mobile app.
type AnalyzeRequest struct {
	Name1     string      `json:"name1"`
	Name2     string      `json:"name2"`
	Series    string      `json:"series"`    // "fibonacci" or "prime"
	Mode      string      `json:"mode"`      // "couple" (default) or "crush"
	Features  *[5]float64 `json:"features"`  // nil = randomize
	Randomize bool        `json:"randomize"` // if true, generate random features
}

// AnalyzeResponse is returned to the mobile app.
type AnalyzeResponse struct {
	NameResult  nameengine.NameResult `json:"name_result"`
	Features    [5]float64            `json:"features"`     // after nudge applied
	RawFeatures [5]float64            `json:"raw_features"` // before nudge
	Phase       classifier.Phase      `json:"phase"`
	// NamesVerdict is what the names alone chose on the wheel of fate;
	// NamesAgree is true when it matches the classified phase.
	NamesVerdict classifier.Verdict `json:"names_verdict"`
	NamesAgree   bool               `json:"names_agree"`
	Narrative    string             `json:"narrative"`
}

// Handler holds dependencies for HTTP handlers.
type Handler struct {
	Claude *claudeclient.Client
}

// NewHandler creates a Handler.
func NewHandler(claudeClient *claudeclient.Client) *Handler {
	return &Handler{Claude: claudeClient}
}

// HandleAnalyze is POST /analyze
func (h *Handler) HandleAnalyze(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req AnalyzeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, "invalid request body", http.StatusBadRequest)
		return
	}

	// Validate names
	req.Name1 = strings.TrimSpace(req.Name1)
	req.Name2 = strings.TrimSpace(req.Name2)
	if req.Name1 == "" || req.Name2 == "" {
		writeError(w, "both name1 and name2 are required", http.StatusBadRequest)
		return
	}

	// Resolve series
	s := series.FibonacciSeries
	if strings.ToLower(req.Series) == "prime" {
		s = series.PrimeSeries
	}

	// Resolve mode
	mode := classifier.ModeCouple
	if strings.ToLower(req.Mode) == string(classifier.ModeCrush) {
		mode = classifier.ModeCrush
	}

	// Run name engine
	nameResult := nameengine.Analyze(req.Name1, req.Name2, s)

	// Resolve features
	var rawFeatures [5]float64
	if req.Randomize || req.Features == nil {
		rawFeatures = randomFeatures()
	} else {
		rawFeatures = *req.Features
		// Clamp all to [0,1]
		for i := range rawFeatures {
			rawFeatures[i] = clamp(rawFeatures[i], 0, 1)
		}
	}

	// The names' own verdict, then every name effect on the features
	verdict := classifier.Wheel(nameResult.RemainingCount, mode)
	nudgedFeatures := nameengine.ApplyNudge(rawFeatures, nameResult, verdict.Centroid)

	// Classify
	phase := classifier.Classify(nudgedFeatures, mode)
	namesAgree := verdict.Name == phase.Name

	// Generate narrative via Claude
	narrative, err := h.Claude.GenerateNarrative(claudeclient.NarrativeRequest{
		Name1:          req.Name1,
		Name2:          req.Name2,
		CommonLetters:  nameResult.CommonLetters,
		TotalWeight:    nameResult.TotalWeight,
		Modulus:        nameResult.Modulus,
		ReducedWeight:  nameResult.ReducedWeight,
		NormalizedSum:  nameResult.NormalizedSum,
		SeriesUsed:     nameResult.SeriesUsed,
		PredictedPhase: phase.Name,
		PhaseEmoji:     phase.Emoji,
		PhaseSummary:   phase.Summary,
		Confidence:     phase.Confidence,
		IntimacyNudge:  nameResult.IntimacyNudge,
		PassionNudge:   nameResult.PassionNudge,
		Affinity:       nameResult.Affinity,
		Share1:         nameResult.Share1,
		VerdictName:    verdict.Name,
		VerdictEmoji:   verdict.Emoji,
		NamesAgree:     namesAgree,
		Crush:          mode == classifier.ModeCrush,
	})
	if err != nil {
		log.Printf("narrative generation failed: %v", err)
		// Degrade gracefully — return result without narrative
		narrative = "The stars are quiet tonight. Try again for your reading."
	}

	resp := AnalyzeResponse{
		NameResult:   nameResult,
		RawFeatures:  rawFeatures,
		Features:     nudgedFeatures,
		Phase:        phase,
		NamesVerdict: verdict,
		NamesAgree:   namesAgree,
		Narrative:    narrative,
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	json.NewEncoder(w).Encode(resp)
}

// HandleHealth is GET /health
func HandleHealth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

// HandleOptions handles CORS preflight
func HandleOptions(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
	w.WriteHeader(http.StatusNoContent)
}

// randomFeatures generates a plausible random feature vector.
// Weighted toward realistic relationship scenarios.
func randomFeatures() [5]float64 {
	return [5]float64{
		randFloat(0.3, 0.95), // Intimacy  — rarely zero
		randFloat(0.1, 0.9),  // Passion   — wide range
		randFloat(0.2, 0.95), // Commitment
		randFloat(0.3, 0.95), // Gottman   — rarely rock-bottom
		randFloat(0.0, 0.6),  // Asymmetry — skewed low (most couples try)
	}
}

func randFloat(min, max float64) float64 {
	return min + rand.Float64()*(max-min)
}

func clamp(v, min, max float64) float64 {
	if v < min {
		return min
	}
	if v > max {
		return max
	}
	return v
}

func writeError(w http.ResponseWriter, msg string, status int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}
