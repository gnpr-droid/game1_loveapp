import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { AnalyzeResponse } from '@/api/types';
import { pairLabel } from '@/lib/share';
import { shipName } from '@/lib/shipName';
import { colors, radius, spacing } from '@/theme';

interface Props {
  result: AnalyzeResponse;
  showNames: boolean;
  ref?: Ref<StoryCardHandle>;
}

export type StoryCardHandle = ComponentRef<typeof View>;

/** Card width on screen; the shared image is rendered at 1080×1920 from it. */
export const STORY_WIDTH = 270;

const shortName = (name: string) => name.split(' / ')[0];

/**
 * A 9:16 card made for Instagram/TikTok Stories and WhatsApp.
 * collapsable={false} keeps Android from flattening the view before capture.
 */
export function StoryCard({ result, showNames, ref }: Props) {
  const { name_result: nr, phase, names_verdict: verdict, names_agree: agree } = result;
  const crush = phase.mode === 'crush';

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <Text style={styles.brand}>{crush ? '🌙 LOVEAPP · A SECRET READING' : '💞 LOVEAPP'}</Text>

      <View style={styles.center}>
        <Text style={styles.pair} numberOfLines={2}>
          {pairLabel(nr.name1, nr.name2, showNames)}
        </Text>
        {showNames && <Text style={styles.couple}>✨ {shipName(nr.name1, nr.name2)} ✨</Text>}

        <Text style={styles.emoji}>{phase.emoji}</Text>
        <Text style={styles.phase}>{phase.name}</Text>
        <Text style={styles.match}>{Math.round(phase.confidence * 100)}% match</Text>
      </View>

      <View style={[styles.verdict, agree && styles.verdictAgree]}>
        <View style={styles.voices}>
          <View style={styles.voice}>
            <Text style={styles.voiceLabel}>Names say</Text>
            <Text style={styles.voiceEmoji}>{verdict.emoji}</Text>
            <Text style={styles.voiceName} numberOfLines={2}>
              {shortName(verdict.name)}
            </Text>
          </View>
          <Text style={styles.vs}>{agree ? '=' : '≠'}</Text>
          <View style={styles.voice}>
            <Text style={styles.voiceLabel}>Heart says</Text>
            <Text style={styles.voiceEmoji}>{phase.emoji}</Text>
            <Text style={styles.voiceName} numberOfLines={2}>
              {shortName(phase.name)}
            </Text>
          </View>
        </View>
        <Text style={styles.verdictText}>{agree ? 'Fate and heart agree ✨' : 'Fate and heart disagree…'}</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.cta}>What do your names reveal?</Text>
        <Text style={styles.fun}>just for fun ✨</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: STORY_WIDTH,
    aspectRatio: 9 / 16,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.accent,
    padding: spacing.md,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { color: colors.muted, fontSize: 10, letterSpacing: 2, fontWeight: '700' },
  center: { alignItems: 'center', gap: 4 },
  pair: { color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  couple: { color: colors.gold, fontSize: 14, fontWeight: '700' },
  emoji: { fontSize: 64, marginTop: spacing.sm },
  phase: { color: colors.text, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  match: { color: colors.gold, fontSize: 14, fontWeight: '700' },
  verdict: {
    alignSelf: 'stretch',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  verdictAgree: { borderColor: colors.gold },
  voices: { flexDirection: 'row', alignItems: 'center' },
  voice: { flex: 1, alignItems: 'center' },
  voiceLabel: { color: colors.muted, fontSize: 10 },
  voiceEmoji: { fontSize: 24 },
  voiceName: { color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  vs: { color: colors.gold, fontSize: 18, fontWeight: '800', paddingHorizontal: spacing.xs },
  verdictText: { color: colors.text, fontSize: 12, textAlign: 'center' },
  footer: { alignItems: 'center', gap: 2 },
  cta: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  fun: { color: colors.muted, fontSize: 10 },
});
