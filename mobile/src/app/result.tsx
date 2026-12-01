import { router } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, View } from 'react-native';

import { LetterTiles } from '@/components/LetterTiles';
import { NameBond } from '@/components/NameBond';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ProfileComparison } from '@/components/ProfileComparison';
import { ScoreBars } from '@/components/ScoreBars';
import { StoryCard, type StoryCardHandle } from '@/components/StoryCard';
import { explain } from '@/lib/explain';
import { FEATURES, SOURCES } from '@/lib/features';
import { buildTiles } from '@/lib/nameMatch';
import { shareStory, shareText } from '@/lib/share';
import { shipName } from '@/lib/shipName';
import { useAnalysis } from '@/state/AnalysisContext';
import { colors, radius, spacing } from '@/theme';

export default function ResultScreen() {
  const { result, fateFlags, reset } = useAnalysis();

  const storyRef = useRef<StoryCardHandle>(null);
  // A crush's name stays off the shared card unless the user opts in
  const [showNames, setShowNames] = useState(() => result?.phase.mode !== 'crush');
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const tiles = useMemo(() => {
    if (!result) return null;
    const nr = result.name_result;
    return buildTiles(nr.name1, nr.name2, nr.weights1, nr.weights2);
  }, [result]);

  // No result (e.g. right after "Try another couple" while the screen animates out)
  if (!result || !tiles) return <View style={styles.content} />;

  const { name_result: nr, phase, features, narrative } = result;
  const metas = FEATURES[phase.mode];
  const why = explain(result);
  const seriesLabel = nr.series_used === 'prime' ? 'primes' : 'Fibonacci';
  const usedFate = fateFlags.some(Boolean);
  const pct = (v: number) => Math.round(v * 100);
  const couple = shipName(nr.name1, nr.name2);
  // The wheel starts once every letter tile has faded
  const tilesDone = 300 + (tiles[0].length + tiles[1].length) * 90 + 500;

  const startOver = () => {
    router.dismissAll();
    reset();
  };

  const share = async (asImage: boolean) => {
    setSharing(true);
    setShareError(null);
    try {
      const text = shareText(result, showNames);
      if (asImage) await shareStory(storyRef, text);
      else await Share.share({ message: text });
    } catch {
      setShareError('Sharing didn’t work this time. Try again, or share as text.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.cardTitle}>The letters you share cancel out</Text>
        <LetterTiles name={nr.name1} tiles={tiles[0]} delay={300} />
        <LetterTiles name={nr.name2} tiles={tiles[1]} delay={300 + tiles[0].length * 90} />
        <Text style={styles.body}>
          Shared: <Text style={styles.strong}>{nr.common_letters.map((c) => c.toUpperCase()).join(' ') || 'none'}</Text>
          {'\n'}What remains weighs <Text style={styles.strong}>{nr.total_weight}</Text> in {seriesLabel}. Reduced by
          the prime {nr.modulus}, that leaves <Text style={styles.strong}>{nr.reduced_weight}</Text>, a name energy of{' '}
          <Text style={styles.strong}>{nr.normalized_sum.toFixed(2)}</Text>.
        </Text>
        {usedFate && (
          <Text style={styles.note}>🎲 Values left to fate were drawn from your two names. Same names, same fate.</Text>
        )}
      </Card>

      <Card>
        <View style={styles.bondHeader}>
          <Text style={styles.cardTitle}>Your name bond</Text>
          <Text style={styles.couple}>✨ {couple}</Text>
        </View>
        <NameBond result={result} metas={metas} delay={tilesDone} />
      </Card>

      <Card style={styles.phaseCard}>
        <Text style={styles.emoji}>{phase.emoji}</Text>
        <Text style={styles.phaseName}>{phase.name}</Text>
        <Text style={styles.confidence}>{pct(phase.confidence)}% match</Text>
        <Text style={styles.summary}>{phase.summary}</Text>
        <Text style={styles.basis}>{phase.basis}</Text>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Share your reading</Text>
        <View style={styles.storyWrap}>
          <StoryCard ref={storyRef} result={result} showNames={showNames} />
        </View>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.strong}>Show names on the card</Text>
            <Text style={styles.caption}>
              {phase.mode === 'crush'
                ? 'Off keeps your crush private: only initials are shown.'
                : 'Off shows only your initials.'}
            </Text>
          </View>
          <Switch
            value={showNames}
            onValueChange={setShowNames}
            trackColor={{ true: colors.accent, false: colors.cardBorder }}
            accessibilityLabel="Show names on the card"
          />
        </View>
        <PrimaryButton title="Share to Stories 📸" loading={sharing} onPress={() => share(true)} />
        <PrimaryButton title="Share as text" variant="ghost" disabled={sharing} onPress={() => share(false)} />
        {shareError && <Text style={styles.error}>{shareError}</Text>}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Why this result</Text>
        <Text style={styles.body}>
          {why.closeCall ? (
            <>
              A close call: you sit between <Text style={styles.strong}>{phase.name}</Text> ({pct(phase.confidence)}%)
              and <Text style={styles.strong}>{why.runnerUp.name}</Text> ({pct(why.runnerUp.confidence)}%).
            </>
          ) : (
            <>
              A clear match. The next closest is <Text style={styles.strong}>{why.runnerUp.name}</Text> at{' '}
              {pct(why.runnerUp.confidence)}%.
            </>
          )}
        </Text>
        {why.reasons.map((r) => (
          <Text key={r.label} style={styles.body}>
            • <Text style={styles.strong}>{r.label} {r.you}</Text> is nearer {phase.name} (typical {r.winner}) than{' '}
            {why.runnerUp.name} (typical {r.runnerUp}).
          </Text>
        ))}
        <ProfileComparison
          metas={metas}
          you={features}
          typical={phase.centroid}
          typicalLabel={phase.name}
          fateFlags={fateFlags}
        />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>The oracle speaks</Text>
        {narrative
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((para, i) => (
            <Text key={i} style={styles.narrative}>
              {para.trim()}
            </Text>
          ))}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>How close you came to each profile</Text>
        <ScoreBars scores={phase.all_scores} winner={phase.name} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>How this reading works</Text>
        <Text style={styles.body}>
          Your five answers are compared with five profiles drawn from relationship research. The closest profile wins,
          and the percentages show how strongly each one fits. Your names add a small mystical nudge through their
          energy, affinity, balance and the wheel of fate: at most 15 points on any score, all shown in your name bond.
        </Text>
        {SOURCES[phase.mode].map((s) => (
          <View key={s.citation} style={styles.source}>
            <Text style={styles.sourceFinding}>{s.finding}</Text>
            <Text style={styles.sourceCitation}>{s.citation}</Text>
          </View>
        ))}
      </Card>

      <PrimaryButton title="Try another reading" variant="ghost" onPress={startOver} />
    </ScrollView>
  );
}

function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  strong: { color: colors.text, fontWeight: '700' },
  note: { color: colors.gold, fontSize: 13, lineHeight: 19 },
  bondHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  couple: { color: colors.gold, fontSize: 15, fontWeight: '700' },
  phaseCard: { alignItems: 'center', borderColor: colors.accent },
  storyWrap: { alignItems: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchText: { flex: 1, gap: 2 },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  error: { color: colors.error, textAlign: 'center' },
  emoji: { fontSize: 64 },
  phaseName: { color: colors.text, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  confidence: { color: colors.gold, fontSize: 16, fontWeight: '700' },
  summary: { color: colors.text, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  basis: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 19, fontStyle: 'italic' },
  narrative: { color: colors.text, fontSize: 16, lineHeight: 25 },
  source: { gap: 2, borderLeftWidth: 2, borderLeftColor: colors.accent, paddingLeft: spacing.sm },
  sourceFinding: { color: colors.text, fontSize: 14, lineHeight: 20 },
  sourceCitation: { color: colors.muted, fontSize: 12, lineHeight: 17 },
});
