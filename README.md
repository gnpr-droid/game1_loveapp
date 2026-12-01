# loveapp — Go backend

Relationship classification engine with name-magic mechanic and Claude-powered narrative.

## Prerequisites
- Go 1.22+
- Anthropic API key from platform.claude.com

## Setup

```bash
# 1. Clone / open in VS Code
code .

# 2. Install dependencies
go mod tidy

# 3. Set your API key
cp .env.example .env
# Edit .env and paste your key from platform.claude.com

# 4. Run the server
go run ./cmd/server
# → loveapp server listening on :8080
```

## Test the API

```bash
# Health check
curl http://localhost:8080/health

# Analyze with randomized features
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -d '{"name1":"Grace","name2":"Carlos","series":"fibonacci","randomize":true}'

# Analyze with explicit features
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "name1": "Grace",
    "name2": "Carlos",
    "series": "fibonacci",
    "features": [0.85, 0.12, 0.88, 0.82, 0.08]
  }'
```

## Run tests

```bash
go test ./...
```

## Project structure

```
loveapp/
├── cmd/server/main.go          # Entry point
├── api/handlers.go             # HTTP handlers + request/response types
├── internal/
│   ├── series/                 # Fibonacci & prime letter weights
│   ├── nameengine/             # Name analysis + feature nudge
│   ├── classifier/             # Weighted Euclidean + softmax classifier
│   └── claude/                 # Anthropic API client + prompt builder
├── .env.example
└── go.mod
```

## Feature vector

| Index | Name | Description | Range |
|-------|------|-------------|-------|
| 0 | I — Intimacy | Emotional closeness | 0–1 |
| 1 | P — Passion | Physical attraction | 0–1 |
| 2 | C — Commitment | Long-term intent | 0–1 |
| 3 | G — Gottman ratio | Positive:negative ratio | 0–1 |
| 4 | A — Asymmetry | Imbalance in effort | 0–1 (0=balanced) |

## Relationship phases

| Phase | Emoji |
|-------|-------|
| Situationship / Casual | 🌀 |
| Committed Monogamy | 💍 |
| Ethical Non-Monogamy | 🌿 |
| Companionate / Roommate | 🏡 |
| Breakdown / Strained | ⛈️ |

## Next step: React Native frontend

```bash
npx create-expo-app loveapp-mobile --template blank-typescript
cd loveapp-mobile
npx expo install expo-slider
```

The mobile app will POST to `http://localhost:8080/analyze` during dev,
and your deployed server URL in production.
