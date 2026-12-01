import { StyleSheet, Text, View } from 'react-native';

import type { PhaseScore } from '@/api/types';
import { colors, radius, spacing } from '@/theme';

/** Ranked confidence for every archetype; the winner is highlighted. */
export function ScoreBars({ scores, winner }: { scores: PhaseScore[]; winner: string }) {
  return (
    <View style={styles.list}>
      {scores.map((s) => {
        const pct = Math.round(s.confidence * 100);
        const isWinner = s.name === winner;
        return (
          <View key={s.name} style={styles.item}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, isWinner && styles.winner]}>
                {s.emoji} {s.name}
              </Text>
              <Text style={[styles.pct, isWinner && styles.winner]}>{pct}%</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${pct}%`, backgroundColor: isWinner ? colors.accent : colors.muted },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  item: { gap: spacing.xs },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  pct: { color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  winner: { color: colors.text, fontWeight: '700' },
  track: { height: 8, borderRadius: radius.sm, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.sm },
});
