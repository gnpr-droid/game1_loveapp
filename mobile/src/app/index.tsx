import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Mode, SeriesName } from '@/api/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAnalysis } from '@/state/AnalysisContext';
import { colors, radius, spacing } from '@/theme';

const SERIES_OPTIONS: { value: SeriesName; label: string; hint: string }[] = [
  { value: 'fibonacci', label: 'Fibonacci', hint: 'A=0 · B=1 · C=1 · D=2 · E=3…' },
  { value: 'prime', label: 'Primes', hint: 'A=2 · B=3 · C=5 · D=7 · E=11…' },
];

const MODE_OPTIONS: { value: Mode; label: string; hint: string }[] = [
  { value: 'couple', label: '💑 We’re together', hint: 'Read the relationship you share' },
  { value: 'crush', label: '🌙 There’s someone…', hint: 'A crush or a connection. Maybe not yet, maybe never.' },
];

export default function NamesScreen() {
  const { mode, name1, name2, series, update } = useAnalysis();
  const canContinue = name1.trim().length > 0 && name2.trim().length > 0;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>💞 What do your names reveal?</Text>
        <Text style={styles.subtitle}>
          Your names hold a hidden number. The letters you share cancel out, and what remains shapes your
          destiny.
        </Text>

        <View style={styles.optionRow}>
          {MODE_OPTIONS.map((opt) => {
            const selected = mode === opt.value;
            return (
              <Pressable
                key={opt.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => update({ mode: opt.value })}
                style={[styles.optionCard, selected && styles.optionSelected]}
              >
                <Text style={styles.optionLabel}>{opt.label}</Text>
                <Text style={styles.optionHint}>{opt.hint}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.inputs}>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={colors.muted}
            value={name1}
            onChangeText={(t) => update({ name1: t })}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <Text style={styles.heart}>♥</Text>
          <TextInput
            style={styles.input}
            placeholder={mode === 'crush' ? 'The name you can’t stop thinking of' : 'Their name'}
            placeholderTextColor={colors.muted}
            value={name2}
            onChangeText={(t) => update({ name2: t })}
            autoCapitalize="words"
          />
        </View>

        <Text style={styles.section}>Choose your sacred sequence</Text>
        <View style={styles.optionRow}>
          {SERIES_OPTIONS.map((opt) => {
            const selected = series === opt.value;
            return (
              <Pressable
                key={opt.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => update({ series: opt.value })}
                style={[styles.optionCard, selected && styles.optionSelected]}
              >
                <Text style={styles.optionLabel}>{opt.label}</Text>
                <Text style={styles.optionHint}>{opt.hint}</Text>
              </Pressable>
            );
          })}
        </View>

        <PrimaryButton title="Continue" disabled={!canContinue} onPress={() => router.push('/features')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  title: { color: colors.text, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  inputs: { gap: spacing.sm, alignItems: 'stretch' },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    fontSize: 18,
  },
  heart: { color: colors.accent, fontSize: 22, textAlign: 'center' },
  section: { color: colors.text, fontSize: 16, fontWeight: '700' },
  optionRow: { flexDirection: 'row', gap: spacing.sm },
  optionCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  optionSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  optionLabel: { color: colors.text, fontSize: 16, fontWeight: '700' },
  optionHint: { color: colors.muted, fontSize: 12 },
});
