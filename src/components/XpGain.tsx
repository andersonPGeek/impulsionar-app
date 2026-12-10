import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { colors, fonts } from '@/theme';

/** "+XP" que pula e sobe quando o servidor concede pontos. */
export function XpGain({ gain }: { gain: { amount: number; key: number } | null }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!gain) return;
    t.value = 0;
    t.value = withSequence(withSpring(1, { damping: 7 }), withDelay(900, withTiming(2, { duration: 500 })));
  }, [gain, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : t.value <= 1 ? 1 : 2 - t.value,
    transform: [{ translateY: -24 * t.value }, { scale: t.value <= 1 ? 0.5 + t.value * 0.7 : 1.2 }],
  }));
  if (!gain) return null;
  return (
    <Animated.Text pointerEvents="none" style={[styles.text, style]}>
      +{gain.amount} XP
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  text: {
    position: 'absolute',
    right: 16,
    top: 40,
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.gold,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowRadius: 6,
  },
});
