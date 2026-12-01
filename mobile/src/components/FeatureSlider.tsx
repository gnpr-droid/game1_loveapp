import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FeatureMeta } from '@/lib/features';
import { colors, radius, spacing } from '@/theme';

interface Props {
  meta: FeatureMeta;
  value: number;
  fate: boolean;
  onChange: (value: number) => void;
  onToggleFate: () => void;
}

export function FeatureSlider({ meta, value, fate, onChange, onToggleFate }: Props) {
  const [showWhy, setShowWhy] = useState(false);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Why ${meta.label} matters`}
          onPress={() => setShowWhy((v) => !v)}
          hitSlop={8}
          style={styles.labelRow}
        >
          <Text style={styles.label}>{meta.label}</Text>
          <Text style={[styles.info, showWhy && styles.infoOn]}>ⓘ</Text>
        </Pressable>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: fate }}
          onPress={onToggleFate}
          style={[styles.fate, fate && styles.fateOn]}
        >
          <Text style={styles.fateText}>🎲 {fate ? 'Fate decides' : 'Let fate decide'}</Text>
        </Pressable>
      </View>
      <Text style={styles.question}>{meta.question}</Text>
      {showWhy && <Text style={styles.why}>{meta.why}</Text>}

      {fate ? (
        <Text style={styles.mystery}>✨ your names will decide ✨</Text>
      ) : (
        <>
          <Slider
            value={value}
            onValueChange={onChange}
            minimumValue={0}
            maximumValue={1}
            step={0.01}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor={colors.cardBorder}
            thumbTintColor={colors.accent}
            accessibilityLabel={meta.label}
          />
          <View style={styles.scale}>
            <Text style={styles.scaleText}>{meta.low}</Text>
            <Text style={styles.value}>{Math.round(value * 100)}</Text>
            <Text style={styles.scaleText}>{meta.high}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { color: colors.text, fontSize: 18, fontWeight: '700' },
  info: { color: colors.muted, fontSize: 16 },
  infoOn: { color: colors.gold },
  why: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  question: { color: colors.muted, fontSize: 14 },
  fate: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  fateOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  fateText: { color: colors.text, fontSize: 12 },
  mystery: { color: colors.gold, textAlign: 'center', paddingVertical: spacing.md },
  scale: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scaleText: { color: colors.muted, fontSize: 12 },
  value: { color: colors.text, fontWeight: '700' },
});
