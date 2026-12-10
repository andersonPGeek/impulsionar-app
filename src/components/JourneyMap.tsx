import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, fonts, shadow } from '@/theme';
import { PressableScale } from './PressableScale';

export type JourneyStep = { id: string; label: string; icon: string; done: boolean; soon?: boolean; onPress?: () => void };

function Pulse() {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!reduce) t.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false);
  }, [reduce, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - t.value), transform: [{ scale: 1 + t.value * 0.6 }] }));
  return <Animated.View pointerEvents="none" style={[styles.pulse, style]} />;
}

/** Mapa da jornada (F17): trilha de fases com a próxima pulsando, estilo mapa de jogo. */
export function JourneyMap({ steps }: { steps: JourneyStep[] }) {
  const current = steps.findIndex((s) => !s.done && !s.soon);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {steps.map((s, i) => {
        const isCurrent = i === current;
        const bg = s.done ? colors.growth : isCurrent ? colors.gold : s.soon ? colors.border : colors.white;
        return (
          <Animated.View key={s.id} entering={FadeInRight.delay(70 * i).duration(260)} style={styles.stepWrap}>
            {i > 0 && <View style={[styles.line, steps[i - 1].done && { backgroundColor: colors.growth }]} />}
            <PressableScale haptic onPress={s.onPress} disabled={!s.onPress} accessibilityLabel={`${s.label}${s.done ? ', concluída' : ''}`} style={{ alignItems: 'center' }}>
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                {isCurrent && <Pulse />}
                <View style={[styles.node, { backgroundColor: bg }, isCurrent && styles.currentNode]}>
                  <MaterialCommunityIcons
                    name={(s.done ? 'check-bold' : s.soon ? 'lock' : s.icon) as never}
                    size={isCurrent ? 30 : 24}
                    color={s.done ? colors.white : s.soon ? colors.muted : colors.deepOcean}
                  />
                </View>
              </View>
              <Text style={[styles.label, isCurrent && { color: colors.deepOcean, fontFamily: fonts.headingBold }]} numberOfLines={2}>
                {s.label}
              </Text>
            </PressableScale>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 18, paddingHorizontal: 14, alignItems: 'flex-start' },
  stepWrap: { flexDirection: 'row', alignItems: 'flex-start' },
  line: { width: 26, height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: 27 },
  node: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.white,
    ...shadow.card,
  },
  currentNode: { width: 66, height: 66, borderRadius: 33, marginTop: -3 },
  pulse: { position: 'absolute', width: 66, height: 66, borderRadius: 33, backgroundColor: colors.gold },
  label: { width: 76, marginTop: 8, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted },
});
