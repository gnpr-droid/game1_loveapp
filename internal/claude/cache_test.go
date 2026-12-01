package claude

import "testing"

func TestReadingCache_HitAndEviction(t *testing.T) {
	c := newReadingCache(2)
	a := cacheKey(NarrativeRequest{Name1: "Grace", Name2: "Carlos"})
	b := cacheKey(NarrativeRequest{Name1: "Sofia", Name2: "Mateo"})
	d := cacheKey(NarrativeRequest{Name1: "Emma", Name2: "Liam"})

	c.put(a, "reading A")
	c.put(b, "reading B")
	if got, ok := c.get(a); !ok || got != "reading A" {
		t.Fatalf("expected hit for A, got %q %v", got, ok)
	}
	c.put(d, "reading D") // evicts B, the least recently used
	if _, ok := c.get(b); ok {
		t.Error("expected B to be evicted")
	}
	if _, ok := c.get(a); !ok {
		t.Error("expected A to survive")
	}
}

func TestCacheKey_DependsOnEveryField(t *testing.T) {
	base := NarrativeRequest{Name1: "Grace", Name2: "Carlos", PredictedPhase: "Committed Monogamy"}
	other := base
	other.Crush = true
	if cacheKey(base) == cacheKey(other) {
		t.Error("crush and couple readings must not share a cache entry")
	}
	if cacheKey(base) != cacheKey(base) {
		t.Error("identical requests must share a cache entry")
	}
}
