import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingLogo } from '@/components/FloatingLogo';
import { FloatingParticles } from '@/components/FloatingParticles';
import { GameButton } from '@/components/GameButton';
import { Wordmark } from '@/components/Wordmark';
import { useSession } from '@/lib/session';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, fonts, nightGradient } from '@/theme';

/** Tela de boas-vindas: "menu principal" do jogo da carreira. */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { enterDemo } = useSession();

  return (
    <LinearGradient colors={nightGradient} style={[styles.root, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar style="light" />
      <FloatingParticles count={18} />
      <View style={styles.center}>
        <Animated.View entering={FadeInUp.springify().damping(12)}>
          <FloatingLogo size={130} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(250).springify()} style={{ alignItems: 'center', marginTop: 24 }}>
          <Wordmark size={40} light />
          <Text style={styles.tag}>Sua carreira é uma jornada.{'\n'}Cada passo vale XP.</Text>
        </Animated.View>
      </View>
      <Animated.View entering={FadeInDown.delay(500).springify()} style={{ gap: 14 }}>
        <GameButton title="Começar jornada" onPress={() => router.push('/(auth)/entrar?modo=cadastro')} />
        <GameButton title="Já tenho conta" variant="ghost" onPress={() => router.push('/(auth)/entrar')} />
        <Text style={styles.demo} onPress={enterDemo} accessibilityRole="button">
          {isSupabaseConfigured ? 'Explorar sem conta' : 'Explorar em modo demonstração'}
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tag: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 25, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 12 },
  demo: { fontFamily: fonts.bodySemi, color: colors.growthLight, textAlign: 'center', padding: 8, fontSize: 15 },
});
