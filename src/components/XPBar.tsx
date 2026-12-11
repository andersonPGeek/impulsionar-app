import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Journey } from '@/game/journey';
import { colors, fonts, radius } from '@/theme';

/** Barra de XP com preenchimento animado e brilho correndo por cima. */
export function XPBar({ xp, journey, dark = false }: { xp: number; journey: Journey; dark?: boolean }) {
  const cur = journey.levels[journey.current];
  const next = journey.levels[journey.current + 1];
  const level = { name: journey.summit ? 'Cume' : cur.name, icon: journey.summit ? 'flag-variant' : cur.icon, progress: journey.progress };
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  const shine = useSharedValue(-1);
  const bump = useSharedValue(1);

  useEffect(() => {
    fill.value = reduce ? level.progress : withSpring(level.progress, { damping: 14, stiffness: 80 });
    if (!reduce) bump.value = withSequence(withTiming(1.12, { duration: 150 }), withSpring(1));
  }, [level.progress, reduce, fill, bump]);

  useEffect(() => {
    if (reduce) return;
    shine.value = withRepeat(
      withDelay(1200, withTiming(2, { duration: 1400, easing: Easing.inOut(Easing.quad) })),
      -1,
      false,
    );
  }, [reduce, shine]);

  const fillStyle = useAnimatedStyle(() => ({ width: Math.max(14, width * fill.value) }));
  const shineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shine.value * width }, { skewX: '-20deg' }] }));
  const xpStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  const textColor = dark ? colors.white : colors.deepOcean;

  return (
    <View accessible accessibilityLabel={`Nível ${level.name}, ${xp} XP`}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <MaterialCommunityIcons name={level.icon as never} size={16} color={dark ? colors.gold : colors.goldDark} />
          <Text style={[styles.level, { color: textColor }]}>{level.name}</Text>
        </View>
        <Animated.Text style={[styles.xp, xpStyle]}>{xp} XP</Animated.Text>
      </View>
      <View
        style={[styles.track, dark && { backgroundColor: 'rgba(255,255,255,0.15)' }]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View style={[styles.fill, fillStyle]}>
          <LinearGradient colors={[colors.growthLight, colors.growth]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          <Animated.View style={[styles.shine, shineStyle]} />
        </Animated.View>
      </View>
      <Text style={[styles.next, { color: dark ? 'rgba(255,255,255,0.75)' : colors.muted }]}>
        {journey.summit
          ? 'Você chegou ao cume da jornada!'
          : journey.waiting
            ? 'Missões deste nível chegam em breve'
            : `Faltam ${journey.remaining} ${journey.remaining === 1 ? 'missão' : 'missões'} para ${next ? next.name : 'o cume'}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  level: { fontFamily: fonts.headingBold, fontSize: 16 },
  xp: { fontFamily: fonts.heading, fontSize: 16, color: colors.growth },
  track: { height: 16, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, overflow: 'hidden' },
  shine: { position: 'absolute', top: 0, bottom: 0, left: -30, width: 24, backgroundColor: 'rgba(255,255,255,0.55)' },
  next: { marginTop: 6, fontFamily: fonts.body, fontSize: 12 },
});
