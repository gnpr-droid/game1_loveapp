// Client-side mirror of the backend's letter cancellation, used only to
// draw which tiles get crossed out. The backend stays the source of truth
// for weights and nudges.

export interface LetterTile {
  char: string;
  removed: boolean;
  /** Series weight for kept letters (from the backend response). */
  weight?: number;
}

function normalize(name: string): string[] {
  return [...name.toLowerCase()].filter((ch) => /\p{L}/u.test(ch));
}

function frequencies(letters: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const ch of letters) m.set(ch, (m.get(ch) ?? 0) + 1);
  return m;
}

/**
 * Marks shared letters as removed (by min frequency, earliest occurrences
 * first — same order as removeCommon in nameengine.go) and attaches the
 * backend weights to the letters that remain.
 */
export function buildTiles(
  name1: string,
  name2: string,
  weights1: number[] = [],
  weights2: number[] = [],
): [LetterTile[], LetterTile[]] {
  const n1 = normalize(name1);
  const n2 = normalize(name2);
  const f1 = frequencies(n1);
  const f2 = frequencies(n2);

  const common = new Map<string, number>();
  for (const [ch, c1] of f1) {
    const c2 = f2.get(ch);
    if (c2) common.set(ch, Math.min(c1, c2));
  }

  const mark = (letters: string[], weights: number[]): LetterTile[] => {
    const left = new Map(common);
    let w = 0;
    return letters.map((char) => {
      const n = left.get(char) ?? 0;
      if (n > 0) {
        left.set(char, n - 1);
        return { char, removed: true };
      }
      return { char, removed: false, weight: weights[w++] };
    });
  };

  return [mark(n1, weights1), mark(n2, weights2)];
}
