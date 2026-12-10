import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

/** Ícone da aba que dá um pulo quando é selecionado. */
export function TabIcon({ name, color, focused }: { name: string; color: ColorValue; focused: boolean }) {
  const y = useSharedValue(0);
  const s = useSharedValue(1);
  useEffect(() => {
    if (focused) {
      y.value = withSequence(withTiming(-8, { duration: 120 }), withSpring(0, { damping: 6 }));
      s.value = withSequence(withTiming(1.25, { duration: 120 }), withSpring(1.1));
    } else {
      s.value = withSpring(1);
    }
  }, [focused, y, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { scale: s.value }] }));
  return (
    <Animated.View style={style}>
      <MaterialCommunityIcons name={name as never} size={26} color={color as string} />
    </Animated.View>
  );
}
