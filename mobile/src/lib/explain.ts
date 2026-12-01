import type { AnalyzeResponse, PhaseScore } from '@/api/types';
import { FEATURES } from '@/lib/features';

export interface Reason {
  label: string;
  you: number;
  winner: number;
  runnerUp: number;
}

export interface Explanation {
  runnerUp: PhaseScore;
  /** Winner and runner-up within 15 points of confidence. */
  closeCall: boolean;
  /** Dimensions that tipped the result toward the winner, strongest first (max 2). */
  reasons: Reason[];
}

const pct = (v: number) => Math.round(v * 100);

export function explain({ phase, features }: AnalyzeResponse): Explanation {
  const runnerUp = phase.all_scores[1];
  const metas = FEATURES[phase.mode];

  const reasons = phase.drivers
    .filter((d) => d.impact > 0)
    .slice(0, 2)
    .map(({ dimension: i }) => ({
      label: metas[i].label,
      you: pct(features[i]),
      winner: pct(phase.centroid[i]),
      runnerUp: pct(runnerUp.centroid[i]),
    }));

  return { runnerUp, closeCall: phase.confidence - runnerUp.confidence < 0.15, reasons };
}
