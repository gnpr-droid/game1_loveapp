import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Platform, Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import type { AnalyzeResponse } from '@/api/types';
import type { StoryCardHandle } from '@/components/StoryCard';
import { shipName } from '@/lib/shipName';

/** "Grace" → "G." — what the card shows when names are hidden. */
export function initial(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first ? `${first}.` : '?';
}

/** The pair as it should appear when shared, respecting the privacy choice. */
export function pairLabel(name1: string, name2: string, showNames: boolean): string {
  return showNames ? `${name1} ♥ ${name2}` : `${initial(name1)} ♥ ${initial(name2)}`;
}

export function shareText(result: AnalyzeResponse, showNames: boolean): string {
  const { name_result: nr, phase, names_verdict: verdict, names_agree: agree } = result;
  const who = showNames ? `${shipName(nr.name1, nr.name2)} (${pairLabel(nr.name1, nr.name2, true)})` : pairLabel(nr.name1, nr.name2, false);
  const names = agree ? 'Our names agree! ✨' : `Our names say ${verdict.emoji} ${verdict.name}.`;
  return `${who}: ${phase.emoji} ${phase.name}, ${Math.round(phase.confidence * 100)}% match. ${names} Read yours on LoveApp (just for fun ✨)`;
}

/**
 * Shares the Story card as a 1080×1920 image. Falls back to text on web
 * (file sharing isn't supported there) or when sharing is unavailable.
 */
export async function shareStory(card: RefObject<StoryCardHandle | null>, fallbackText: string): Promise<void> {
  if (Platform.OS !== 'web' && card.current && (await Sharing.isAvailableAsync())) {
    const uri = await captureRef(card, { format: 'png', width: 1080, height: 1920, result: 'tmpfile' });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your reading' });
    return;
  }
  await Share.share({ message: fallbackText });
}
