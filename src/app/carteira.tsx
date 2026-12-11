import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AchievementShare } from '@/components/AchievementShare';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ACHIEVEMENTS, achievementByCode, type Achievement } from '@/game/catalog';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

/** Carteira de conquistas: todas as medalhas do catálogo, desbloqueadas e por desbloquear. */
export default function Carteira() {
  const insets = useSafeAreaInsets();
  const { dashboard } = useGame();
  const unlocked = new Set(dashboard?.unlockedCodes ?? []);
  const [selected, setSelected] = useState<Achievement | null>(null);
  // Vindo da celebração ("Ver certificado"), já abre o certificado daquela conquista.
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  const [sharing, setSharing] = useState<Achievement | null>(() => (abrir ? (achievementByCode(abrir) ?? null) : null));
  const info = sharing ? dashboard?.unlocked.find((u) => u.code === sharing.code) : undefined;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.soft }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <ScreenHeader title="Carteira de conquistas" subtitle={`${unlocked.size} de ${ACHIEVEMENTS.length} medalhas · toque numa medalha para compartilhar`} />
      <AchievementShare
        key={sharing?.code ?? 'none'}
        achievement={sharing}
        unlockedAt={info?.unlockedAt}
        verificationCode={info?.verificationCode}
        ownerName={dashboard?.profile.displayName ?? 'Você'}
        avatar={dashboard?.profile.avatar}
        onClose={() => setSharing(null)}
      />
      {selected && (
        <Animated.View key={selected.code} entering={FadeIn} style={styles.detail}>
          <Text style={styles.detailTitle}>{selected.name}</Text>
          <Text style={styles.detailText}>Como desbloquear: {selected.criterion}</Text>
          <Text style={styles.detailCat}>Certificado: {selected.category}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons name="lock" size={14} color={colors.muted} />
            <Text style={[styles.detailState, { flex: 1 }]}>Ainda bloqueada. Complete o critério acima para ganhar esta medalha.</Text>
          </View>
        </Animated.View>
      )}
      <View style={styles.grid}>
        {ACHIEVEMENTS.map((a, i) => {
          const on = unlocked.has(a.code);
          return (
            <Animated.View key={a.code} entering={FadeIn.delay(30 * i).duration(260)} style={styles.cell}>
              <PressableScale haptic onPress={() => (on ? setSharing(a) : setSelected(a))} style={{ alignItems: 'center' }} accessibilityLabel={`${a.name}, ${on ? 'desbloqueada' : 'bloqueada'}`}>
                <LinearGradient colors={on ? ['#FDE68A', colors.gold] : ['#F3F4F6', '#D1D5DB']} style={[styles.medal, selected?.code === a.code && styles.selected]}>
                  <MaterialCommunityIcons name={(on ? a.icon : 'lock') as never} size={30} color={on ? colors.deepOcean : '#9CA3AF'} />
                </LinearGradient>
                <Text style={[styles.name, !on && { color: colors.muted }]} numberOfLines={2}>
                  {a.name}
                </Text>
              </PressableScale>
            </Animated.View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingTop: 16 },
  cell: { width: '33.33%', alignItems: 'center', marginBottom: 18 },
  medal: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white, ...shadow.card },
  selected: { borderColor: colors.growth },
  name: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean, textAlign: 'center', marginTop: 8, paddingHorizontal: 4 },
  detail: { margin: 20, marginBottom: 0, backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, ...shadow.card },
  detailTitle: { fontFamily: fonts.heading, fontSize: 18, color: colors.deepOcean },
  detailText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, marginTop: 6 },
  detailCat: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, marginTop: 4 },
  detailState: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean, marginTop: 8 },
});
