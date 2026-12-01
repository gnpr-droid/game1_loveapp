import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import type { LetterTile } from '@/lib/nameMatch';
import { colors, radius, spacing } from '@/theme';

interface Props {
  name: string;
  tiles: LetterTile[];
  /** Delay before shared letters start fading out, in ms. */
  delay?: number;
}

/** One name spelled out as tiles; shared letters fade and get struck through. */
export function LetterTiles({ name, tiles, delay = 0 }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.name}>{name}</Text>
      <View style={styles.row}>
        {tiles.map((tile, i) => (
          <Tile key={i} tile={tile} delay={delay + i * 90} />
        ))}
      </View>
    </View>
  );
}

function Tile({ tile, delay }: { tile: LetterTile; delay: number }) {
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!tile.removed) return;
    Animated.timing(fade, { toValue: 0.25, duration: 500, delay, useNativeDriver: true }).start();
  }, [tile.removed, delay, fade]);

  return (
    <Animated.View style={[styles.tile, tile.removed && styles.removed, { opacity: fade }]}>
      <Text style={[styles.char, tile.removed && styles.struck]}>{tile.char.toUpperCase()}</Text>
      <Text style={styles.weight}>{tile.removed ? '×' : (tile.weight ?? '')}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  name: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tile: {
    minWidth: 40,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
  },
  removed: { backgroundColor: 'transparent', borderColor: colors.cardBorder },
  char: { color: colors.text, fontSize: 20, fontWeight: '800' },
  struck: { textDecorationLine: 'line-through' },
  weight: { color: colors.gold, fontSize: 11, fontVariant: ['tabular-nums'] },
});
