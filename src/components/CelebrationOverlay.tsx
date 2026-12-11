import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Modal, Platform, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { useGame } from '@/lib/game';
import { colors, fonts } from '@/theme';
import { Confetti } from './Confetti';
import { GameButton } from './GameButton';
import { Medal } from './Medal';

/**
 * Celebração de conquista (spec 5.5): medalha revelada, confete, critério atingido e certificado.
 * Mostra uma conquista por vez; ao continuar, marca como celebrada para não repetir.
 */
export function CelebrationOverlay() {
  const { celebration, dismissCelebration } = useGame();

  useEffect(() => {
    if (celebration && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [celebration]);

  if (!celebration) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={dismissCelebration} statusBarTranslucent>
      <Animated.View key={celebration.id} entering={FadeIn.duration(250)} style={styles.backdrop}>
        <Confetti burstKey={celebration.id.length + celebration.code.length} />
        <Animated.Text entering={ZoomIn.delay(150).duration(350)} style={styles.kicker}>
          CONQUISTA DESBLOQUEADA!
        </Animated.Text>
        <Medal icon={celebration.icon} />
        <Animated.View entering={FadeInDown.delay(500).duration(350)} style={{ alignItems: 'center' }}>
          <Text style={styles.title}>{celebration.name}</Text>
          <Text style={styles.why}>{celebration.criterion}</Text>
          <Text style={styles.text}>Seu certificado digital fica guardado na carteira de conquistas.</Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(700).duration(350)} style={styles.actions}>
          <GameButton title="Continuar" onPress={dismissCelebration} />
          <GameButton
            title="Ver certificado"
            variant="ghost"
            onPress={() => {
              const code = celebration.code;
              dismissCelebration();
              router.push(`/carteira?abrir=${code}` as Href);
            }}
          />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.96)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  kicker: { fontFamily: fonts.heading, fontSize: 18, color: colors.gold, letterSpacing: 2, marginBottom: -10, textAlign: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 30, color: colors.white, textAlign: 'center' },
  why: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.growthLight, textAlign: 'center', marginTop: 8 },
  text: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 10, lineHeight: 21, maxWidth: 320 },
  actions: { alignSelf: 'stretch', gap: 12, marginTop: 28 },
});
