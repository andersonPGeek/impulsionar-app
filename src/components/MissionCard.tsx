import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Mission } from '@/game/demo';
import { colors, fonts, radius, shadow } from '@/theme';
import { PressableScale } from './PressableScale';

type Props = { mission: Mission; index: number; onComplete: (m: Mission) => void };

/** Cartão de missão: entra em cascata, balança o ícone e solta um "+XP" ao concluir. */
export function MissionCard({ mission, index, onComplete }: Props) {
  const wiggle = useSharedValue(0);
  const floatXp = useSharedValue(0);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value}deg` }] }));
  const xpStyle = useAnimatedStyle(() => ({
    opacity: floatXp.value === 0 ? 0 : 1 - floatXp.value,
    transform: [{ translateY: -40 * floatXp.value }, { scale: 1 + floatXp.value * 0.4 }],
  }));

  const handlePress = () => {
    if (mission.done) return;
    wiggle.set(withSequence(withTiming(-14, { duration: 70 }), withTiming(14, { duration: 70 }), withTiming(-8, { duration: 70 }), withSpring(0)));
    floatXp.set(withSequence(withTiming(0.001, { duration: 0 }), withTiming(1, { duration: 900 })));
    onComplete(mission);
  };

  return (
    <Animated.View entering={FadeInDown.delay(120 * index).springify().damping(14)}>
      <PressableScale
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`Missão ${mission.title}, vale ${mission.xp} XP`}
        style={[styles.card, mission.done && styles.done]}
      >
        <Animated.View style={[styles.icon, { backgroundColor: mission.color + '22' }, iconStyle]}>
          <MaterialCommunityIcons name={mission.icon as never} size={28} color={mission.color} />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{mission.title}</Text>
          <Text style={styles.desc}>{mission.description}</Text>
        </View>
        {mission.done ? (
          <MaterialCommunityIcons name="check-circle" size={30} color={colors.growth} />
        ) : (
          <View style={styles.xpChip}>
            <Text style={styles.xpText}>+{mission.xp}</Text>
            <Text style={styles.xpLabel}>XP</Text>
          </View>
        )}
        <Animated.Text pointerEvents="none" style={[styles.floating, xpStyle]}>
          +{mission.xp} XP
        </Animated.Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 12,
    borderBottomWidth: 4,
    borderBottomColor: colors.border,
    ...shadow.card,
  },
  done: { opacity: 0.65 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  desc: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  xpChip: { alignItems: 'center', backgroundColor: colors.gold, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  xpText: { fontFamily: fonts.heading, fontSize: 16, color: '#451A03' },
  xpLabel: { fontFamily: fonts.headingBold, fontSize: 10, color: '#451A03', marginTop: -2 },
  floating: { position: 'absolute', right: 16, top: 6, fontFamily: fonts.heading, fontSize: 18, color: colors.growth },
});
