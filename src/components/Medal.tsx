import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { colors, goldGradient } from '@/theme';

/** Medalha que gira para revelar e fica com raios de luz girando atrás. */
export function Medal({ icon = 'trophy', size = 150, locked = false }: { icon?: string; size?: number; locked?: boolean }) {
  const reduce = useReducedMotion();
  const reveal = useSharedValue(reduce ? 1 : 0);
  const rays = useSharedValue(0);

  useEffect(() => {
    if (reduce || locked) return;
    reveal.value = withDelay(200, withSpring(1, { damping: 9, stiffness: 90 }));
    rays.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false);
  }, [reduce, locked, reveal, rays]);

  const medalStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, reveal.value * 1.5),
    transform: [{ scale: 0.3 + reveal.value * 0.7 }, { rotateY: `${(1 - reveal.value) * 540}deg` }],
  }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: reveal.value * 0.9, transform: [{ rotate: `${rays.value}deg` }] }));

  const big = size * 1.9;
  return (
    <View style={{ width: big, height: big, alignItems: 'center', justifyContent: 'center' }}>
      {!locked && (
        <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, raysStyle]}>
          {Array.from({ length: 12 }).map((_, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                width: 14,
                height: big,
                borderRadius: 7,
                backgroundColor: i % 2 ? 'rgba(251,191,36,0.25)' : 'rgba(46,204,112,0.22)',
                transform: [{ rotate: `${i * 15}deg` }],
              }}
            />
          ))}
        </Animated.View>
      )}
      <Animated.View style={medalStyle}>
        <LinearGradient
          colors={locked ? ['#E5E7EB', '#9CA3AF'] : goldGradient}
          style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: locked ? '#D1D5DB' : '#FEF3C7' }}
        >
          <MaterialCommunityIcons name={(locked ? 'lock' : icon) as never} size={size * 0.48} color={locked ? '#6B7280' : colors.deepOcean} />
        </LinearGradient>
      </Animated.View>
    </View>
  );
}
