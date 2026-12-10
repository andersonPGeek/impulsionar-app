import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingParticles } from '@/components/FloatingParticles';
import { MissionCard } from '@/components/MissionCard';
import { PressableScale } from '@/components/PressableScale';
import { XPBar } from '@/components/XPBar';
import { DEMO_BADGES, DEMO_MISSIONS, type Mission } from '@/game/demo';
import { useSession } from '@/lib/session';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

export default function Inicio() {
  const insets = useSafeAreaInsets();
  const { progress, demo, addDemoXp, signOut } = useSession();
  const [missions, setMissions] = useState<Mission[]>(DEMO_MISSIONS);
  const [notice, setNotice] = useState<string | null>(null);

  const complete = (m: Mission) => {
    if (!demo) {
      // No modo real o XP só é concedido pelo backend quando a ação acontece de verdade.
      setNotice('Esta missão abre na próxima versão. O XP será concedido pelo servidor.');
      return;
    }
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setMissions((ms) => ms.map((x) => (x.id === m.id ? { ...x, done: true } : x)));
    addDemoXp(m.xp);
    setTimeout(() => router.push({ pathname: '/conquista', params: { titulo: m.title, xp: String(m.xp), icone: m.icon } }), 900);
  };

  const first = progress.displayName.split(' ')[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <FloatingParticles count={12} height={260} />
          <View style={styles.topRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.hello} numberOfLines={1}>Olá, {first}! 👋</Text>
              <Text style={styles.helloSub}>Pronto para a missão de hoje?</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <StreakChip days={progress.streakDays} />
              <PressableScale onPress={signOut} accessibilityLabel="Sair" style={styles.avatar}>
                <MaterialCommunityIcons name="logout" size={20} color={colors.white} />
              </PressableScale>
            </View>
          </View>
          <View style={styles.xpCard}>
            <XPBar xp={progress.xp} dark />
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {demo && (
            <Animated.View entering={FadeIn} style={styles.demoBanner}>
              <MaterialCommunityIcons name="flask-outline" size={18} color={colors.purple} />
              <Text style={styles.demoText}>Modo demonstração: o progresso não é salvo.</Text>
            </Animated.View>
          )}

          <PressableScale style={styles.quick} onPress={() => setNotice('Diário de carreira chega na próxima versão ✍️')}>
            <LinearGradient colors={[colors.growthLight, colors.growthDark]} style={styles.quickIcon}>
              <MaterialCommunityIcons name="microphone" size={26} color={colors.white} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickTitle}>Registrar no diário</Text>
              <Text style={styles.quickText}>Conte uma conquista por voz ou texto</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={colors.deepOcean} />
          </PressableScale>

          {notice && (
            <Animated.Text entering={FadeIn} style={styles.notice} onPress={() => setNotice(null)}>
              {notice}
            </Animated.Text>
          )}

          <SectionTitle icon="sword-cross" title="Missões do dia" />
          {missions.map((m, i) => (
            <MissionCard key={m.id} mission={m} index={i} onComplete={complete} />
          ))}

          <SectionTitle icon="medal" title="Carteira de conquistas" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }}>
            {DEMO_BADGES.map((b, i) => (
              <Animated.View key={b.id} entering={FadeInRight.delay(80 * i).springify()}>
                <PressableScale
                  style={[styles.badge, !b.unlocked && { opacity: 0.55 }]}
                  onPress={() =>
                    b.unlocked
                      ? router.push({ pathname: '/conquista', params: { titulo: b.name, xp: '0', icone: b.icon } })
                      : setNotice(`"${b.name}" ainda está bloqueada. Complete missões para desbloquear!`)
                  }
                >
                  <LinearGradient
                    colors={b.unlocked ? ['#FDE68A', colors.gold] : ['#E5E7EB', '#D1D5DB']}
                    style={styles.badgeCircle}
                  >
                    <MaterialCommunityIcons name={(b.unlocked ? b.icon : 'lock') as never} size={30} color={b.unlocked ? colors.deepOcean : '#6B7280'} />
                  </LinearGradient>
                  <Text style={styles.badgeName} numberOfLines={2}>
                    {b.name}
                  </Text>
                </PressableScale>
              </Animated.View>
            ))}
          </ScrollView>

          <SectionTitle icon="radar" title="Radar Impulsionar" />
          <View style={styles.radar}>
            <MaterialCommunityIcons name="newspaper-variant-multiple" size={28} color={colors.deepOcean} />
            <Text style={styles.radarText}>Notícias e tendências da sua área aparecem aqui. Cada leitura relevante vale XP.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function SectionTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <View style={styles.section}>
      <MaterialCommunityIcons name={icon as never} size={22} color={colors.growth} />
      <Text style={styles.sectionText}>{title}</Text>
    </View>
  );
}

function StreakChip({ days }: { days: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    s.value = withRepeat(withSequence(withTiming(1.2, { duration: 500 }), withTiming(1, { duration: 500 })), -1);
  }, [reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <View style={styles.streak} accessibilityLabel={`Sequência de ${days} dias`}>
      <Animated.Text style={[{ fontSize: 16 }, style]}>🔥</Animated.Text>
      <Text style={styles.streakText}>{days}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  hello: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  helloSub: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  xpCard: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(251,191,36,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  streakText: { fontFamily: fonts.heading, color: colors.gold, fontSize: 16 },
  body: { padding: 20 },
  demoBanner: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FAF5FF', borderRadius: radius.md, padding: 10, marginBottom: 14 },
  demoText: { fontFamily: fonts.bodyMedium, color: colors.purple, fontSize: 13, flex: 1 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, ...shadow.card },
  quickIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  quickTitle: { fontFamily: fonts.headingBold, fontSize: 16, color: colors.deepOcean },
  quickText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  notice: { marginTop: 12, backgroundColor: '#ECFDF5', color: colors.growthDark, fontFamily: fonts.bodyMedium, padding: 12, borderRadius: radius.md, overflow: 'hidden' },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 26, marginBottom: 12 },
  sectionText: { fontFamily: fonts.heading, fontSize: 19, color: colors.deepOcean },
  badge: { width: 96, alignItems: 'center' },
  badgeCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white, ...shadow.card },
  badgeName: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean, textAlign: 'center', marginTop: 8 },
  radar: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed' },
  radarText: { flex: 1, fontFamily: fonts.body, color: colors.muted, fontSize: 13, lineHeight: 19 },
});
