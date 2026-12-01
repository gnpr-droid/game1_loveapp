import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import type { AnalyzeResponse } from '@/api/types';
import type { FeatureMeta } from '@/lib/features';
import { colors, radius, spacing } from '@/theme';

interface Props {
  result: AnalyzeResponse;
  metas: FeatureMeta[];
  /** When the wheel starts crossing out, in ms (after the letter tiles finish). */
  delay: number;
}

const STEP_MS = 650;
const pct = (v: number) => Math.round(v * 100);
const shortName = (name: string) => name.split(' / ')[0];

/** The names read as a pair: the wheel of fate, affinity, balance, and what they changed. */
export function NameBond({ result, metas, delay }: Props) {
  const { name_result: nr, names_verdict: verdict, names_agree: agree, phase, raw_features: raw, features } = result;
  const emojiByName = Object.fromEntries(phase.all_scores.map((s) => [s.name, s.emoji]));
  const changes = metas
    .map((meta, i) => ({ label: meta.label, before: pct(raw[i]), after: pct(features[i]) }))
    .filter((c) => c.before !== c.after);

  return (
    <View style={styles.wrap}>
      <View style={styles.section}>
        <Text style={styles.heading}>The wheel of fate</Text>
        <Text style={styles.body}>
          {nr.remaining_count > 0 ? (
            <>
              <Text style={styles.strong}>{nr.remaining_count}</Text> letters remain, so the names count{' '}
              {nr.remaining_count} around the wheel and cross out where they land, until one is left.
            </>
          ) : (
            <>Every letter cancelled: a perfect mirror. The wheel falls straight to its brightest fate.</>
          )}
        </Text>
        <View style={styles.wheel}>
          {verdict.wheel.map((name) => {
            const order = verdict.eliminated.indexOf(name);
            return (
              <WheelChip
                key={name}
                emoji={emojiByName[name] ?? '•'}
                label={shortName(name)}
                order={order}
                delay={order >= 0 ? delay + order * STEP_MS : delay + verdict.eliminated.length * STEP_MS}
              />
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Affinity · {pct(nr.affinity)}%</Text>
        <Text style={styles.body}>
          {nr.cancelled_letters} of your {nr.total_letters} letters cancel out. The more you share, the closer the names
          are made of the same material.
        </Text>
        <View style={styles.rail}>
          <View style={[styles.fill, { width: `${pct(nr.affinity)}%` }]} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Balance</Text>
        <Text style={styles.body}>Who carries the letters that remain.</Text>
        <View style={styles.split}>
          <View style={[styles.segment, styles.segment1, { flex: Math.max(nr.share1, 0.02) }]} />
          <View style={[styles.segment, styles.segment2, { flex: Math.max(1 - nr.share1, 0.02) }]} />
        </View>
        <View style={styles.splitLabels}>
          <Text style={styles.splitLabel}>
            <Text style={[styles.dot, { color: colors.accent }]}>● </Text>
            {nr.name1} {pct(nr.share1)}%
          </Text>
          <Text style={styles.splitLabel}>
            {nr.name2} {100 - pct(nr.share1)}%<Text style={[styles.dot, { color: colors.gold }]}> ●</Text>
          </Text>
        </View>
      </View>

      <View style={[styles.verdict, agree && styles.verdictAgree]}>
        <View style={styles.voices}>
          <Voice label="Your names say" emoji={verdict.emoji} name={shortName(verdict.name)} />
          <Text style={styles.vs}>{agree ? '=' : '≠'}</Text>
          <Voice label="Your answers say" emoji={phase.emoji} name={shortName(phase.name)} />
        </View>
        <Text style={styles.verdictText}>
          {agree
            ? 'Fate and heart agree. Your names chose the same path your answers did.'
            : `Fate and heart pull in different directions. Your names lean toward ${shortName(verdict.name)}, and they nudged your scores a little that way.`}
        </Text>
      </View>

      {changes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading}>What your names changed</Text>
          {changes.map((c) => {
            const d = c.after - c.before;
            return (
              <View key={c.label} style={styles.changeRow}>
                <Text style={styles.body}>{c.label}</Text>
                <Text style={styles.changeValue}>
                  {c.before} → {c.after}{' '}
                  <Text style={{ color: d > 0 ? colors.gold : colors.accent }}>
                    ({d > 0 ? '+' : '−'}
                    {Math.abs(d)})
                  </Text>
                </Text>
              </View>
            );
          })}
          <Text style={styles.caption}>Names can move any score by at most 15 points. Your answers decide the rest.</Text>
        </View>
      )}
    </View>
  );
}

function WheelChip({ emoji, label, order, delay }: { emoji: string; label: string; order: number; delay: number }) {
  const [anim] = useState(() => new Animated.Value(0));
  const eliminated = order >= 0;

  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 400, delay, useNativeDriver: true }).start();
  }, [anim, delay]);

  // Eliminated chips fade back; the survivor pops.
  const style = eliminated
    ? { opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }
    : { transform: [{ scale: anim.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1.15, 1.05] }) }] };

  return (
    <Animated.View
      style={[styles.chip, !eliminated && styles.chipWinner, style]}
      accessibilityLabel={eliminated ? `${label}, crossed out ${order + 1}` : `${label}, chosen by your names`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipLabel, eliminated && styles.struck]} numberOfLines={2}>
        {label}
      </Text>
      {eliminated && <Text style={styles.chipOrder}>{order + 1}</Text>}
    </Animated.View>
  );
}

function Voice({ label, emoji, name }: { label: string; emoji: string; name: string }) {
  return (
    <View style={styles.voice}>
      <Text style={styles.voiceLabel}>{label}</Text>
      <Text style={styles.voiceEmoji}>{emoji}</Text>
      <Text style={styles.voiceName}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  section: { gap: spacing.sm },
  heading: { color: colors.text, fontSize: 15, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  strong: { color: colors.text, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  wheel: { flexDirection: 'row', gap: spacing.xs },
  chip: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.bg,
  },
  chipWinner: { borderColor: colors.gold, backgroundColor: colors.accentSoft },
  chipEmoji: { fontSize: 22 },
  chipLabel: { color: colors.text, fontSize: 10, textAlign: 'center' },
  struck: { textDecorationLine: 'line-through' },
  chipOrder: { color: colors.muted, fontSize: 10 },
  rail: { height: 8, borderRadius: 4, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  split: { flexDirection: 'row', height: 8, gap: 2 },
  segment: { height: '100%' },
  segment1: { backgroundColor: colors.accent, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
  segment2: { backgroundColor: colors.gold, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  splitLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  splitLabel: { color: colors.text, fontSize: 13, fontVariant: ['tabular-nums'] },
  dot: { fontSize: 11 },
  verdict: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.bg,
  },
  verdictAgree: { borderColor: colors.gold },
  voices: { flexDirection: 'row', alignItems: 'center' },
  voice: { flex: 1, alignItems: 'center', gap: 2 },
  voiceLabel: { color: colors.muted, fontSize: 12 },
  voiceEmoji: { fontSize: 32 },
  voiceName: { color: colors.text, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  vs: { color: colors.gold, fontSize: 24, fontWeight: '800', paddingHorizontal: spacing.sm },
  verdictText: { color: colors.text, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  changeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  changeValue: { color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
