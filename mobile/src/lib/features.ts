import type { FeatureVector, Mode } from '@/api/types';

export interface FeatureMeta {
  key: string;
  label: string;
  question: string;
  low: string;
  high: string;
  /** Research behind this dimension, shown behind the ⓘ button. */
  why: string;
  /** Range "fate" draws from. Couple ranges match randomFeatures() in the Go backend. */
  random: [number, number];
}

export interface Source {
  citation: string;
  finding: string;
}

const COUPLE_FEATURES: FeatureMeta[] = [
  {
    key: 'I',
    label: 'Intimacy',
    question: 'How emotionally close do you feel?',
    low: 'Distant',
    high: 'Soulmates',
    why: 'Intimacy is one of the three components of love in Sternberg’s Triangular Theory (1986): warmth, closeness and feeling understood.',
    random: [0.3, 0.95],
  },
  {
    key: 'P',
    label: 'Passion',
    question: 'How strong is the physical spark?',
    low: 'Cold',
    high: 'On fire',
    why: 'Passion is Sternberg’s second component: romance, physical attraction and desire. It is the one that usually fades first over time.',
    random: [0.1, 0.9],
  },
  {
    key: 'C',
    label: 'Commitment',
    question: 'How much do you plan a future together?',
    low: 'Day by day',
    high: 'Forever',
    why: 'Commitment is Sternberg’s third component: the decision to stay and build something together.',
    random: [0.2, 0.95],
  },
  {
    key: 'G',
    label: 'Harmony',
    question: 'Good moments vs. fights (5 good : 1 bad is healthy)',
    low: 'Mostly fights',
    high: '5 : 1 or better',
    why: 'Gottman’s research on couples (1994) found that stable relationships keep about five positive interactions for every negative one, even during conflict.',
    random: [0.3, 0.95],
  },
  {
    key: 'A',
    label: 'Imbalance',
    question: 'Does one of you try much harder?',
    low: 'Balanced',
    high: 'One-sided',
    why: 'Equity theory (Walster, Walster & Berscheid, 1978): when one partner gives much more than the other, satisfaction drops for both.',
    random: [0.0, 0.6],
  },
];

const CRUSH_FEATURES: FeatureMeta[] = [
  {
    key: 'C',
    label: 'Connection',
    question: 'How understood do you feel when you talk?',
    low: 'Barely know them',
    high: 'Deeply',
    why: 'This is Sternberg’s “intimacy” (1986). It can exist without any romance, which he calls “liking”, the root of deep friendship.',
    random: [0.2, 0.9],
  },
  {
    key: 'L',
    label: 'Longing',
    question: 'How often are they on your mind?',
    low: 'Now and then',
    high: 'Constantly',
    why: 'Tennov (1979) named intense longing for someone’s reciprocation “limerence”. It is strongest when the outcome is uncertain.',
    random: [0.4, 0.95],
  },
  {
    key: 'P',
    label: 'Possibility',
    question: 'Could a relationship realistically happen? (availability, distance, life situation)',
    low: 'Not possible now',
    high: 'Totally possible',
    why: 'Commitment needs a real path. Sternberg’s “romantic love” without that path is intimacy and passion with nowhere to go yet.',
    random: [0.1, 0.8],
  },
  {
    key: 'S',
    label: 'Signals',
    question: 'Do they seek you out, remember details, start conversations?',
    low: 'Never',
    high: 'All the time',
    why: 'Reciprocal liking: we tend to like people who show they like us (Backman & Secord, 1959). Their behaviour says more than our hopes do.',
    random: [0.1, 0.85],
  },
  {
    key: 'I',
    label: 'Imbalance',
    question: 'Do you feel much more than they seem to?',
    low: 'Mutual',
    high: 'Only me',
    why: 'Baumeister, Wotman & Stillwell (1993) studied unrequited love and found it painful on both sides: for the one who longs and the one who can’t return it.',
    random: [0.1, 0.8],
  },
];

export const FEATURES: Record<Mode, FeatureMeta[]> = {
  couple: COUPLE_FEATURES,
  crush: CRUSH_FEATURES,
};

export const DEFAULT_FEATURES: FeatureVector = [0.5, 0.5, 0.5, 0.5, 0.2];

export const SOURCES: Record<Mode, Source[]> = {
  couple: [
    {
      citation: 'Sternberg, R. J. (1986). A triangular theory of love. Psychological Review, 93(2).',
      finding: 'Love is built from intimacy, passion and commitment; their mix defines the kind of love.',
    },
    {
      citation: 'Gottman, J. M. (1994). Why Marriages Succeed or Fail.',
      finding: 'About five positive interactions per negative one marks a stable relationship.',
    },
    {
      citation: 'Walster, E., Walster, G. W. & Berscheid, E. (1978). Equity: Theory and Research.',
      finding: 'Uneven give-and-take lowers satisfaction for both partners.',
    },
  ],
  crush: [
    {
      citation: 'Sternberg, R. J. (1986). A triangular theory of love. Psychological Review, 93(2).',
      finding: 'Intimacy alone is “liking”; passion alone is “infatuation”; both together is “romantic love”.',
    },
    {
      citation: 'Tennov, D. (1979). Love and Limerence.',
      finding: 'Intense longing for reciprocation, fed by uncertainty.',
    },
    {
      citation: 'Backman, C. W. & Secord, P. F. (1959). Human Relations, 12(4).',
      finding: 'Feeling liked by someone makes us like them more: signals matter.',
    },
    {
      citation: 'Baumeister, R. F., Wotman, S. R. & Stillwell, A. M. (1993). J. of Personality and Social Psychology, 64(3).',
      finding: 'Unrequited love is common and painful for both people involved.',
    },
  ],
};

// --- Fate drawn from names -------------------------------------------------
// The 🎲 values are seeded by the two names (order doesn't matter), so the
// same pair always gets the same "fate" instead of a new roll every time.

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** One step of mulberry32: a 32-bit seed → a float in [0, 1). */
function mulberry32(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function fateValue(name1: string, name2: string, mode: Mode, index: number): number {
  const names = [name1, name2].map((n) => n.trim().toLowerCase()).sort();
  const u = mulberry32(fnv1a(`${names.join('♥')}|${mode}|${index}`));
  const [min, max] = FEATURES[mode][index].random;
  return min + u * (max - min);
}
