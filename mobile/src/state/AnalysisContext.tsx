import { createContext, useContext, useState, type ReactNode } from 'react';

import type { AnalyzeResponse, FeatureVector, Mode, SeriesName } from '@/api/types';
import { DEFAULT_FEATURES } from '@/lib/features';

interface AnalysisState {
  mode: Mode;
  name1: string;
  name2: string;
  series: SeriesName;
  features: FeatureVector;
  /** Which features "fate" (randomness) decides instead of the user. */
  fateFlags: boolean[];
  result: AnalyzeResponse | null;
}

interface AnalysisContextValue extends AnalysisState {
  update: (patch: Partial<AnalysisState>) => void;
  reset: () => void;
}

const initialState: AnalysisState = {
  mode: 'couple',
  name1: '',
  name2: '',
  series: 'fibonacci',
  features: DEFAULT_FEATURES,
  fateFlags: [false, false, false, false, false],
  result: null,
};

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AnalysisState>(initialState);

  const value: AnalysisContextValue = {
    ...state,
    update: (patch) => setState((s) => ({ ...s, ...patch })),
    reset: () => setState(initialState),
  };

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysis(): AnalysisContextValue {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error('useAnalysis must be used inside AnalysisProvider');
  return ctx;
}
