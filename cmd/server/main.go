// loveapp backend server
// Run: go run ./cmd/server
package main

import (
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/joho/godotenv"

	"loveapp/api"
	claudeclient "loveapp/internal/claude"
)

func main() {
	// Load .env if present (dev convenience)
	_ = godotenv.Load()

	apiKey := os.Getenv("ANTHROPIC_API_KEY")
	if apiKey == "" {
		log.Fatal("ANTHROPIC_API_KEY environment variable is required")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	claude := claudeclient.New(apiKey)
	claude.WorkspaceID = os.Getenv("ANTHROPIC_WORKSPACE_ID")
	h := api.NewHandler(claude)

	mux := http.NewServeMux()
	mux.HandleFunc("/health", api.HandleHealth)
	mux.HandleFunc("/analyze", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions {
			api.HandleOptions(w, r)
			return
		}
		h.HandleAnalyze(w, r)
	})

	addr := fmt.Sprintf(":%s", port)
	log.Printf("loveapp server listening on %s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
