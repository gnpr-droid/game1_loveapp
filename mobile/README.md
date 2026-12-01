# loveapp — mobile (Expo / React Native)

Three-screen flow on top of the Go backend's `POST /analyze`:

1. **Names** (`src/app/index.tsx`): the mode (a couple, or a crush that isn't a relationship),
   two names, and the series (Fibonacci or primes).
2. **Connection** (`src/app/features.tsx`): five sliders per mode, each with an ⓘ explaining the
   research behind it (`src/lib/features.ts`). Tap 🎲 to let fate choose a value; fate is seeded
   from the two names, so the same pair always gets the same values.
3. **Reveal** (`src/app/result.tsx`): shared letters fade out, the kept letters show their series
   weights. The **name bond** card reads the pair: a FLAMES-style wheel of fate (the names' own
   verdict, shown against the answers' result), affinity (share of letters cancelled), balance
   (who keeps the leftover letters) and every score the names moved (max ±15). Then come the phase and its
   research basis, "Why this result" (runner-up, deciding dimensions, you vs. the typical profile),
   the Claude narrative, the ranked scores and the sources. "Share your reading" captures a 9:16
   Story card (`src/components/StoryCard.tsx`) as a 1080×1920 PNG; in crush mode it shows only
   initials unless the user opts in. On web it falls back to sharing text.

## Run

```bash
# terminal 1 — backend (from repo root)
go run ./cmd/server

# terminal 2 — app
cd mobile
npm install --legacy-peer-deps   # see note below
npx expo start                   # scan the QR code with Expo Go
```

The app finds the backend at `http://<the IP Metro runs on>:8080`, so a physical phone on the same
Wi-Fi works with no setup. Set `EXPO_PUBLIC_API_URL` to use a deployed server instead:

```bash
EXPO_PUBLIC_API_URL=https://api.example.com npx expo start
```

## Checks

```bash
npx tsc --noEmit
npx expo lint
```

`--legacy-peer-deps` is needed only because of an upstream peer mismatch in SDK 58
(`react-dom@19.3.1` vs `react@19.3.0`) that the eslint tooling pulls in.
