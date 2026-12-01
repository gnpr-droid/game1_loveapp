import { StyleSheet, Text, View } from 'react-native';

import type { FeatureVector } from '@/api/types';
import type { FeatureMeta } from '@/lib/features';
import { colors, spacing } from '@/theme';

interface Props {
  metas: FeatureMeta[];
  you: FeatureVector;
  typical: FeatureVector;
  typicalLabel: string;
  fateFlags: boolean[];
}

const TICK = colors.text;

/**
 * Bullet-style chart: per dimension, a filled bar for the user's score and
 * a tick for the archetype's typical value. Different mark shapes plus the
 * written numbers mean identity never depends on colour alone.
 */
export function ProfileComparison({ metas, you, typical, typicalLabel, fateFlags }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.legendItem}>
          <View style={styles.swatchBar} />
          <Text style={styles.legendText}>You</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.swatchTick} />
          <Text style={styles.legendText}>Typical {typicalLabel}</Text>
        </View>
      </View>

      {metas.map((meta, i) => {
        const y = Math.round(you[i] * 100);
        const t = Math.round(typical[i] * 100);
        return (
          <View
            key={meta.key}
            style={styles.row}
            accessible
            accessibilityLabel={`${meta.label}: you ${y}, typical ${t}`}
          >
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                {meta.label}
                {fateFlags[i] ? ' 🎲' : ''}
              </Text>
              <Text style={styles.values}>
                <Text style={styles.youValue}>{y}</Text>
                <Text style={styles.typicalValue}> / {t}</Text>
              </Text>
            </View>
            <View style={styles.track}>
              <View style={styles.rail} />
              <View style={[styles.fill, { width: `${y}%` }]} />
              <View style={[styles.tickRing, { left: `${t}%` }]}>
                <View style={styles.tick} />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  legend: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatchBar: { width: 16, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  swatchTick: { width: 3, height: 14, borderRadius: 2, backgroundColor: TICK },
  legendText: { color: colors.muted, fontSize: 12 },
  row: { gap: spacing.xs },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: colors.muted, fontSize: 14 },
  values: { fontVariant: ['tabular-nums'] },
  youValue: { color: colors.text, fontWeight: '700', fontSize: 14 },
  typicalValue: { color: colors.muted, fontSize: 14 },
  track: { height: 18, justifyContent: 'center' },
  rail: { position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: colors.cardBorder },
  fill: { position: 'absolute', left: 0, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  // 2px ring in the card colour keeps the tick readable where it overlaps the bar
  tickRing: {
    position: 'absolute',
    width: 7,
    height: 18,
    marginLeft: -3.5,
    borderRadius: 3,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: { width: 3, height: 14, borderRadius: 2, backgroundColor: TICK },
});
