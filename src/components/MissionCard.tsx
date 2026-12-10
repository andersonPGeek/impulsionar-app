import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, fonts, radius, shadow } from '@/theme';
import { PressableScale } from './PressableScale';

export type Mission = {
  id: string;
  title: string;
  description: string;
  xp: number;
  icon: string;
  color: string;
  done?: boolean;
  soon?: boolean;
  onPress?: () => void;
};

/** Cartão de missão: entra em cascata; concluídas ficam com check. */
export function MissionCard({ mission, index }: { mission: Mission; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(90 * index).springify().damping(14)}>
      <PressableScale
        haptic={!mission.done}
        onPress={mission.done ? undefined : mission.onPress}
        accessibilityRole="button"
        accessibilityLabel={`Missão ${mission.title}${mission.done ? ', concluída' : `, vale ${mission.xp} XP`}`}
        style={[styles.card, mission.done && styles.done]}
      >
        <View style={[styles.icon, { backgroundColor: mission.color + '22' }]}>
          <MaterialCommunityIcons name={mission.icon as never} size={28} color={mission.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{mission.title}</Text>
          <Text style={styles.desc}>{mission.description}</Text>
        </View>
        {mission.done ? (
          <MaterialCommunityIcons name="check-circle" size={30} color={colors.growth} />
        ) : mission.soon ? (
          <View style={[styles.xpChip, { backgroundColor: colors.border }]}>
            <Text style={[styles.xpLabel, { color: colors.muted }]}>EM{'\n'}BREVE</Text>
          </View>
        ) : (
          <View style={styles.xpChip}>
            <Text style={styles.xpText}>+{mission.xp}</Text>
            <Text style={styles.xpLabel}>XP</Text>
          </View>
        )}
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
  done: { opacity: 0.6 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  desc: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  xpChip: { alignItems: 'center', backgroundColor: colors.gold, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, minWidth: 54 },
  xpText: { fontFamily: fonts.heading, fontSize: 16, color: '#451A03' },
  xpLabel: { fontFamily: fonts.headingBold, fontSize: 10, color: '#451A03', marginTop: -2, textAlign: 'center' },
});
