import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { levelFor } from '@/game/levels';
import type { XpEvent } from '@/lib/backend';
import { colors, fonts, nightGradient, radius } from '@/theme';

const RULE_STYLE: Record<string, { label: string; icon: string; color: string }> = {
  onboarding_essencial: { label: 'Início da jornada', icon: 'flag-checkered', color: colors.growth },
  objetivo_definido: { label: 'Objetivo de carreira', icon: 'target', color: colors.goldDark },
  registro_diario_portfolio: { label: 'Diário e portfólio', icon: 'notebook-edit', color: '#3B82F6' },
  leitura_relevante: { label: 'Leituras do Radar', icon: 'radar', color: colors.purple },
  swot_concluido: { label: 'Autoconhecimento', icon: 'compass-rose', color: '#EC4899' },
  microavaliacao_aprovada: { label: 'Microavaliações', icon: 'head-check', color: '#0D9488' },
  formacao_concluida: { label: 'Formação', icon: 'school', color: '#2563EB' },
  evidencia_pratica: { label: 'Prática', icon: 'hammer-wrench', color: '#C2410C' },
  meta_concluida: { label: 'Metas', icon: 'flag-variant', color: '#16A34A' },
  simulacao_entrevista: { label: 'Entrevistas', icon: 'microphone', color: '#E11D48' },
  trilha_concluida: { label: 'Trilhas', icon: 'road-variant', color: '#4F46E5' },
};
const styleFor = (code: string) => RULE_STYLE[code] ?? { label: 'Outros', icon: 'star', color: colors.muted };

function Bar({ value, color, delay }: { value: number; color: string; delay: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withSpring(value, { damping: 15 }));
  }, [value, delay, w]);
  const style = useAnimatedStyle(() => ({ width: `${Math.max(4, w.value * 100)}%` }));
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[styles.barFill, { backgroundColor: color }, style]} />
    </View>
  );
}

/** "De onde veio meu XP": total, divisão por tipo de desafio e linha do tempo de cada ganho. */
export function XpHistorySheet({ visible, onClose, xp, events }: { visible: boolean; onClose: () => void; xp: number; events: XpEvent[] }) {
  const insets = useSafeAreaInsets();
  const level = levelFor(xp);
  const groups = Object.values(
    events.reduce<Record<string, { code: string; total: number; count: number }>>((acc, e) => {
      acc[e.ruleCode] ??= { code: e.ruleCode, total: 0, count: 0 };
      acc[e.ruleCode].total += e.xp;
      acc[e.ruleCode].count += 1;
      return acc;
    }, {}),
  ).sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...groups.map((g) => g.total));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <Animated.View entering={SlideInDown.springify().damping(18)} style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          <LinearGradient colors={nightGradient} style={styles.header}>
            <Text style={styles.kicker}>MINHA EXPERIÊNCIA</Text>
            <Text style={styles.total}>{xp} XP</Text>
            <Text style={styles.level}>
              {level.emoji} Nível {level.name}
              {level.nextMin ? ` · faltam ${level.xpToNext} XP` : ''}
            </Text>
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            {events.length === 0 ? (
              <Text style={styles.empty}>Você ainda não ganhou XP. Complete uma missão para começar! 🚀</Text>
            ) : (
              <>
                <Text style={styles.section}>De onde veio</Text>
                {groups.map((g, i) => {
                  const st = styleFor(g.code);
                  return (
                    <Animated.View key={g.code} entering={FadeInDown.delay(60 * i)} style={styles.group}>
                      <View style={[styles.icon, { backgroundColor: st.color + '22' }]}>
                        <MaterialCommunityIcons name={st.icon as never} size={20} color={st.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.groupRow}>
                          <Text style={styles.groupLabel}>{st.label}</Text>
                          <Text style={[styles.groupXp, { color: st.color }]}>+{g.total} XP</Text>
                        </View>
                        <Bar value={g.total / max} color={st.color} delay={100 + 80 * i} />
                        <Text style={styles.groupCount}>{g.count === 1 ? '1 vez' : `${g.count} vezes`}</Text>
                      </View>
                    </Animated.View>
                  );
                })}
                <Text style={[styles.section, { marginTop: 20 }]}>Cada desafio</Text>
                {events.map((e) => {
                  const st = styleFor(e.ruleCode);
                  return (
                    <View key={e.id} style={styles.event}>
                      <View style={[styles.dot, { backgroundColor: st.color }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.eventTitle}>{e.description}</Text>
                        <Text style={styles.eventDate}>
                          {new Date(e.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                      <Text style={styles.eventXp}>+{e.xp}</Text>
                    </View>
                  );
                })}
              </>
            )}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.soft, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '88%', overflow: 'hidden' },
  handle: { position: 'absolute', top: 8, alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)', zIndex: 2 },
  header: { padding: 24, paddingTop: 28, alignItems: 'center' },
  kicker: { fontFamily: fonts.headingBold, fontSize: 12, letterSpacing: 2, color: colors.gold },
  total: { fontFamily: fonts.heading, fontSize: 40, color: colors.white, marginTop: 4 },
  level: { fontFamily: fonts.bodySemi, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  empty: { fontFamily: fonts.body, color: colors.muted, textAlign: 'center', padding: 20 },
  section: { fontFamily: fonts.heading, fontSize: 17, color: colors.deepOcean, marginBottom: 12 },
  group: { flexDirection: 'row', gap: 12, marginBottom: 14, alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  groupRow: { flexDirection: 'row', justifyContent: 'space-between' },
  groupLabel: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean },
  groupXp: { fontFamily: fonts.heading, fontSize: 14 },
  groupCount: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  event: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  eventTitle: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean },
  eventDate: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  eventXp: { fontFamily: fonts.heading, fontSize: 15, color: colors.growthDark },
});
