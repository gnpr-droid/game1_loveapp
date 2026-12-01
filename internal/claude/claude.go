// Package claude calls the Anthropic API to generate a poetic,
// personalised narrative that ties the name-magic mechanic to
// the classifier result — this is the "mystical reveal" text.
package claude

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const (
	apiURL = "https://api.anthropic.com/v1/messages"
	// Haiku is plenty for a short reading and costs a fraction of Sonnet.
	model = "claude-haiku-5-5"
	// Room for 3–4 short paragraphs with headroom, so a reading is never cut off.
	maxTokens = 1024
)

// Client holds the Anthropic API key.
type Client struct {
	APIKey string
	// WorkspaceID is required only for API keys not scoped to a workspace.
	WorkspaceID string
	HTTPClient  *http.Client
	cache       *readingCache
}

// New creates a Claude client.
func New(apiKey string) *Client {
	return &Client{
		APIKey: apiKey,
		HTTPClient: &http.Client{
			Timeout: 30 * time.Second,
		},
		cache: newReadingCache(10000),
	}
}

// NarrativeRequest contains everything needed to generate the reveal text.
type NarrativeRequest struct {
	Name1          string
	Name2          string
	CommonLetters  []string
	TotalWeight    float64
	Modulus        int
	ReducedWeight  int
	NormalizedSum  float64
	SeriesUsed     string
	PredictedPhase string
	PhaseEmoji     string
	PhaseSummary   string
	Confidence     float64
	IntimacyNudge  float64
	PassionNudge   float64
	Affinity       float64 // share of letters that cancelled, 0–1
	Share1         float64 // name1's share of the leftover letters
	VerdictName    string  // what the names' wheel of fate chose
	VerdictEmoji   string
	NamesAgree     bool // the wheel matches the answers' result
	Crush          bool // a connection, not (yet) a relationship
}

// GenerateNarrative returns the mystical reveal text, from the cache when
// the same request was answered before, otherwise by calling Claude.
func (c *Client) GenerateNarrative(req NarrativeRequest) (string, error) {
	key := cacheKey(req)
	if text, ok := c.cache.get(key); ok {
		return text, nil
	}
	text, err := c.callClaude(req)
	if err != nil {
		return "", err
	}
	c.cache.put(key, text)
	return text, nil
}

// callClaude makes one Messages API request for the reveal text.
func (c *Client) callClaude(req NarrativeRequest) (string, error) {
	prompt := buildPrompt(req)

	body := map[string]interface{}{
		"model":      model,
		"max_tokens": maxTokens,
		// A short creative text gains nothing from thinking, and thinking
		// tokens would count against max_tokens and the bill.
		"thinking": map[string]string{"type": "disabled"},
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
		"system": systemPrompt(req.Crush),
	}

	jsonBody, err := json.Marshal(body)
	if err != nil {
		return "", fmt.Errorf("marshal error: %w", err)
	}

	httpReq, err := http.NewRequest("POST", apiURL, bytes.NewReader(jsonBody))
	if err != nil {
		return "", fmt.Errorf("request error: %w", err)
	}
	httpReq.Header.Set("x-api-key", c.APIKey)
	httpReq.Header.Set("anthropic-version", "2023-06-01")
	httpReq.Header.Set("content-type", "application/json")
	if c.WorkspaceID != "" {
		httpReq.Header.Set("anthropic-workspace-id", c.WorkspaceID)
	}

	resp, err := c.HTTPClient.Do(httpReq)
	if err != nil {
		return "", fmt.Errorf("http error: %w", err)
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", fmt.Errorf("read error: %w", err)
	}

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("api error %d: %s", resp.StatusCode, string(respBytes))
	}

	var result struct {
		StopReason string `json:"stop_reason"`
		Content    []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	}
	if err := json.Unmarshal(respBytes, &result); err != nil {
		return "", fmt.Errorf("unmarshal error: %w", err)
	}
	if result.StopReason == "refusal" {
		return "", fmt.Errorf("Claude declined the request")
	}

	// The response can hold other block types (e.g. thinking) before the
	// text, so collect the text blocks instead of taking the first block.
	var text strings.Builder
	for _, block := range result.Content {
		if block.Type == "text" {
			text.WriteString(block.Text)
		}
	}
	if text.Len() == 0 {
		return "", fmt.Errorf("no text in response from Claude (stop_reason %q)", result.StopReason)
	}
	return strings.TrimSpace(text.String()), nil
}

const baseSystem = `You are a mystical relationship oracle that blends mathematical truth with poetic insight.
Your tone is warm, a little mysterious, and never judgmental.
You write 3–4 short paragraphs.
Always reference the specific names and the letters removed between them.
Always mention the series (fibonacci or primes) and what the weight revealed.
Weave in the name bond: how much the names share, how the leftover letters balance between them, and what the names' wheel of fate chose.
If the names and the answers (the heart) agree, celebrate it; if not, treat it as tension between fate and feeling, never as a contradiction or error.
Always name the relationship phase naturally in the text — never as a label or heading.
End with one short sentence of gentle encouragement.
Readers may be teenagers: keep everything age-appropriate, with no sexual content, and present the reading as playful, never as a certainty.
No bullet points, no headers, no markdown formatting.`

const crushSystem = `
The person asking is NOT in a relationship with the other person. It is a crush or a platonic connection that may never become romantic.
Never claim or imply that the other person secretly feels the same, and never promise a future together.
Honor the feeling as real and valuable whatever it becomes.
Encourage self-respect and respect for the other person's own feelings and choices; never encourage persistence against signals of disinterest.`

func systemPrompt(crush bool) string {
	if crush {
		return baseSystem + crushSystem
	}
	return baseSystem
}

func buildPrompt(r NarrativeRequest) string {
	direction := "stable, grounding energy"
	if r.IntimacyNudge < 0 {
		direction = "exciting but volatile energy"
	}

	kind, axes := "relationship", "intimacy by %+.3f and passion by %+.3f"
	if r.Crush {
		kind, axes = "connection (a crush, not a relationship)", "connection by %+.3f and longing by %+.3f"
	}
	nudges := fmt.Sprintf(axes, r.IntimacyNudge, r.PassionNudge)

	agreement := "it differs from what the answers revealed"
	if r.NamesAgree {
		agreement = "it agrees with what the answers revealed"
	}

	return fmt.Sprintf(`Generate a mystical reading of the %s between %s and %s.

Name analysis:
- Letters removed (shared by both names): %v
- Remaining letters were weighted using the %s series
- Total weight: %.0f, reduced by the prime %d to %d → %.3f
- This weight carries %s, nudging %s
- Affinity: %.0f%% of all letters cancelled between the names
- Balance: %s keeps %.0f%% of the leftover letters, %s keeps %.0f%%
- The names' wheel of fate chose: %s %s (%s)

Classification result:
- Phase: %s %s
- Summary: %s
- Confidence: %.0f%%

Write the reveal narrative now.`,
		kind, r.Name1, r.Name2,
		r.CommonLetters,
		r.SeriesUsed,
		r.TotalWeight, r.Modulus, r.ReducedWeight, r.NormalizedSum,
		direction, nudges,
		r.Affinity*100,
		r.Name1, r.Share1*100, r.Name2, (1-r.Share1)*100,
		r.VerdictEmoji, r.VerdictName, agreement,
		r.PhaseEmoji, r.PredictedPhase,
		r.PhaseSummary,
		r.Confidence*100,
	)
}
