import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { seeded } from '@/game/random';
import { colors } from '@/theme';

type Particle = { x: number; size: number; delay: number; duration: number; color: string };

function Dot({ p, height }: { p: Particle; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(p.delay, withRepeat(withTiming(1, { duration: p.duration, easing: Easing.linear }), -1, false));
  }, [p, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.1 ? t.value * 6 : t.value > 0.8 ? (1 - t.value) * 3 : 0.6,
    transform: [
      { translateY: height - t.value * (height + 40) },
      { translateX: Math.sin(t.value * Math.PI * 4) * 12 },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: p.x, top: 0, width: p.size, height: p.size, borderRadius: p.size / 2, backgroundColor: p.color },
        style,
      ]}
    />
  );
}

/** Bolhas/partículas subindo ao fundo, como num menu de jogo. Desliga com "reduzir movimento". */
export function FloatingParticles({ count = 14, height }: { count?: number; height?: number }) {
  const { width, height: winH } = useWindowDimensions();
  const reduce = useReducedMotion();
  const h = height ?? winH;
  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: seeded(i * 4 + 1) * width,
        size: 4 + seeded(i * 4 + 2) * 10,
        delay: seeded(i * 4 + 3) * 4000,
        duration: 6000 + seeded(i * 4 + 4) * 6000,
        color: [colors.growth, colors.growthLight, 'rgba(255,255,255,0.7)', colors.gold][i % 4],
      })),
    [count, width],
  );
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {particles.map((p, i) => (
        <Dot key={i} p={p} height={h} />
      ))}
    </View>
  );
}
