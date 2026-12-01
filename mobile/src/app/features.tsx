import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { analyze } from '@/api/client';
import type { AnalyzeRequest, FeatureVector } from '@/api/types';
import { FeatureSlider } from '@/components/FeatureSlider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { FEATURES, fateValue } from '@/lib/features';
import { useAnalysis } from '@/state/AnalysisContext';
import { colors, spacing } from '@/theme';

export default function FeaturesScreen() {
  const { mode, name1, name2, series, features, fateFlags, update } = useAnalysis();
  const metas = FEATURES[mode];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allFate = fateFlags.every(Boolean);

  const setFeature = (i: number, v: number) => {
    const next = [...features] as FeatureVector;
    next[i] = v;
    update({ features: next });
  };

  const toggleFate = (i: number) => {
    const next = [...fateFlags];
    next[i] = !next[i];
    update({ fateFlags: next });
  };

  const submit = async () => {
    setLoading(true);
    setError(null);

    // 🎲 values are drawn from the names, so the same pair always gets the same fate.
    const req: AnalyzeRequest = {
      name1,
      name2,
      series,
      mode,
      features: features.map((v, i) => (fateFlags[i] ? fateValue(name1, name2, mode, i) : v)) as FeatureVector,
    };

    try {
      const result = await analyze(req);
      update({ result });
      router.push('/result');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.subtitle}>
        {mode === 'crush'
          ? `Be honest about what you feel for ${name2}. Tap ⓘ to see the research behind each question, or 🎲 to let your names answer.`
          : `Be honest about ${name1} & ${name2}. Tap ⓘ to see the research behind each question, or 🎲 to let your names answer.`}
      </Text>

      <PrimaryButton
        variant="ghost"
        title={allFate ? 'I’ll answer myself' : '🎲 Let fate decide everything'}
        onPress={() => update({ fateFlags: fateFlags.map(() => !allFate) })}
      />

      {metas.map((meta, i) => (
        <FeatureSlider
          key={`${mode}-${meta.key}`}
          meta={meta}
          value={features[i]}
          fate={fateFlags[i]}
          onChange={(v) => setFeature(i, v)}
          onToggleFate={() => toggleFate(i)}
        />
      ))}

      {error && <Text style={styles.error}>{error}</Text>}

      <PrimaryButton
        title={loading ? 'Consulting the stars…' : 'Reveal our destiny ✨'}
        loading={loading}
        onPress={submit}
      />
      {loading && <Text style={styles.hint}>The oracle is writing your reading. This can take a few seconds.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  error: { color: colors.error, textAlign: 'center' },
  hint: { color: colors.muted, textAlign: 'center', fontSize: 13 },
});
