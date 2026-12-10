import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { seeded } from '@/game/random';
import { colors } from '@/theme';

const PALETTE = [colors.growth, colors.gold, colors.deepOceanLight, colors.purple, '#F472B6', colors.growthLight];

type Piece = { x: number; dx: number; rot: number; delay: number; w: number; h: number; color: string; duration: number };

function ConfettiPiece({ piece, height }: { piece: Piece; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.out(Easing.quad) }));
  }, [piece, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value > 0.85 ? (1 - t.value) / 0.15 : 1,
    transform: [
      { translateX: piece.dx * t.value },
      { translateY: -60 + t.value * (height + 80) },
      { rotate: `${piece.rot * t.value}deg` },
      { rotateY: `${t.value * 720}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: piece.x, top: 0, width: piece.w, height: piece.h, backgroundColor: piece.color, borderRadius: 2 },
        style,
      ]}
    />
  );
}

/** Chuva de confete para celebrar conquistas. Muda a `burstKey` para disparar de novo. */
export function Confetti({ burstKey = 0, count = 60 }: { burstKey?: number; count?: number }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (k: number) => seeded(burstKey * 1000 + i * 7 + k);
        return {
          x: r(1) * width,
          dx: (r(2) - 0.5) * 160,
          rot: (r(3) - 0.5) * 1080,
          delay: r(4) * 500,
          w: 6 + r(5) * 6,
          h: 10 + r(6) * 8,
          color: PALETTE[i % PALETTE.length],
          duration: 2200 + r(7) * 1600,
        };
      }),
    [count, width, burstKey],
  );
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <ConfettiPiece key={`${burstKey}-${i}`} piece={p} height={height} />
      ))}
    </View>
  );
}
