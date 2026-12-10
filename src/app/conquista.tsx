import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Confetti } from '@/components/Confetti';
import { GameButton } from '@/components/GameButton';
import { Medal } from '@/components/Medal';
import { colors, fonts } from '@/theme';

/** Celebração de conquista (spec 5.5): medalha revelada, confete, XP e acesso ao certificado. */
export default function Conquista() {
  const { titulo, xp, icone } = useLocalSearchParams<{ titulo?: string; xp?: string; icone?: string }>();
  const pts = Number(xp ?? 0);

  useEffect(() => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.backdrop}>
      <Confetti />
      <Animated.Text entering={ZoomIn.delay(150).springify().damping(8)} style={styles.kicker}>
        CONQUISTA DESBLOQUEADA!
      </Animated.Text>
      <Medal icon={icone ?? 'trophy'} />
      <Animated.View entering={FadeInDown.delay(600).springify()} style={{ alignItems: 'center' }}>
        <Text style={styles.title}>{titulo ?? 'Nova conquista'}</Text>
        {pts > 0 && <Text style={styles.xp}>+{pts} XP</Text>}
        <Text style={styles.text}>Seu certificado digital será gerado e ficará na sua carteira de conquistas.</Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(900).springify()} style={styles.actions}>
        <GameButton title="Continuar" onPress={() => router.back()} />
        <GameButton title="Ver certificado (em breve)" variant="ghost" disabled />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.94)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  kicker: { fontFamily: fonts.heading, fontSize: 18, color: colors.gold, letterSpacing: 2, marginBottom: -10 },
  title: { fontFamily: fonts.heading, fontSize: 30, color: colors.white, textAlign: 'center' },
  xp: { fontFamily: fonts.heading, fontSize: 26, color: colors.growth, marginTop: 6 },
  text: { fontFamily: fonts.body, fontSize: 15, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 10, lineHeight: 22, maxWidth: 320 },
  actions: { alignSelf: 'stretch', gap: 12, marginTop: 32 },
});
