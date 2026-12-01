// Mirrors the JSON contract of the Go backend (api/handlers.go).

export type SeriesName = 'fibonacci' | 'prime';

/** couple = in a relationship; crush = a connection that isn't (yet) one. */
export type Mode = 'couple' | 'crush';

/** [Intimacy, Passion, Commitment, Gottman ratio, Asymmetry], each 0–1. */
export type FeatureVector = [number, number, number, number, number];

export interface AnalyzeRequest {
  name1: string;
  name2: string;
  series: SeriesName;
  mode: Mode;
  features?: FeatureVector;
  randomize?: boolean;
}

export interface NameResult {
  name1: string;
  name2: string;
  common_letters: string[];
  remaining1: string[];
  remaining2: string[];
  weights1: number[];
  weights2: number[];
  total_weight: number;
  modulus: number;
  reduced_weight: number;
  normalized_sum: number;
  intimacy_nudge: number;
  passion_nudge: number;
  series_used: SeriesName;
  total_letters: number;
  /** Shared letters, counted in both names. */
  cancelled_letters: number;
  remaining_count: number;
  /** cancelled / total letters, 0–1. */
  affinity: number;
  affinity_nudge: number;
  /** name1's share of the leftover letters (0.5 if none). */
  share1: number;
  imbalance: number;
  imbalance_nudge: number;
}

/** The names' own answer: a FLAMES-style elimination wheel over the archetypes. */
export interface Verdict {
  name: string;
  emoji: string;
  /** Letters left after cancelling = step size around the wheel. */
  count: number;
  wheel: string[];
  eliminated: string[];
  centroid: FeatureVector;
}

export interface PhaseScore {
  name: string;
  distance: number;
  confidence: number;
  emoji: string;
  centroid: FeatureVector;
}

/** How much one dimension favoured the winner over the runner-up (positive = favoured). */
export interface Driver {
  dimension: number;
  impact: number;
}

export interface Phase {
  name: string;
  confidence: number;
  distance: number;
  all_scores: PhaseScore[];
  emoji: string;
  summary: string;
  basis: string;
  centroid: FeatureVector;
  drivers: Driver[];
  mode: Mode;
}

export interface AnalyzeResponse {
  name_result: NameResult;
  features: FeatureVector;
  raw_features: FeatureVector;
  phase: Phase;
  names_verdict: Verdict;
  names_agree: boolean;
  narrative: string;
}
