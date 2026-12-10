import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme';

const symbol = require('../../assets/logo-symbol.png');

/** Símbolo da marca flutuando, com anéis de energia pulsando atrás. */
export function FloatingLogo({ size = 140 }: { size?: number }) {
  const reduce = useReducedMotion();
  const float = useSharedValue(0);
  const ring = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    float.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
    ring.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false);
  }, [reduce, float, ring]);

  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }, { rotate: `${float.value * 0.4}deg` }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - ring.value), transform: [{ scale: 0.8 + ring.value * 0.9 }] }));

  const circle = size * 1.25;
  return (
    <View style={{ width: circle, height: circle, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[styles.ring, { width: circle, height: circle, borderRadius: circle / 2 }, ringStyle]}
      />
      <View style={[styles.disc, { width: circle * 0.92, height: circle * 0.92, borderRadius: circle }]} />
      <Animated.View style={logoStyle}>
        <Image source={symbol} style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="Logo ImpulsionAR" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 3, borderColor: colors.growth },
  disc: { position: 'absolute', backgroundColor: colors.white, shadowColor: colors.growth, shadowOpacity: 0.6, shadowRadius: 30, elevation: 12 },
});
