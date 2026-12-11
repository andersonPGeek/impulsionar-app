import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';

import { Avatar } from '@/components/Avatar';
import { PressableScale } from '@/components/PressableScale';
import { parseAvatar } from '@/game/avatars';
import { buildJourney, type JourneyLevel } from '@/game/journey';
import { useGame } from '@/lib/game';
import { colors, fonts, nightGradient, radius } from '@/theme';

/**
 * Trilha dos níveis: 6 níveis fixos (iguais para qualquer objetivo), do acampamento base até o cume.
 * Cada nível é um capítulo de missões que passa por todas as partes do app; ao concluir o 6º,
 * a pessoa chega ao cume: pronta para o objetivo (prontidão estimada pelo app).
 */
export default function Niveis() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { dashboard } = useGame();
  const journey = buildJourney(dashboard);
  const av = parseAvatar(dashboard?.profile.avatar);
  const xp = dashboard?.profile.xp ?? 0;
  const goal = dashboard?.goal;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const didScroll = useRef(false);

  const ordered = [...journey.levels].reverse(); // cume no topo, base embaixo

  return (
    <View style={{ flex: 1, backgroundColor: '#071C33' }}>
      <StatusBar style="light" />
      <LinearGradient colors={['#071C33', nightGradient[0], '#0F4A5C']} style={StyleSheet.absoluteFill} />
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <PressableScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Voltar" style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
          </PressableScale>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Trilha até o cume</Text>
            <Text style={styles.subtitle}>{journey.summit ? `Você chegou ao cume! · ${xp} XP` : `Nível ${journey.current + 1} de 6 · ${xp} XP`}</Text>
          </View>
        </View>

        {/* Cume */}
        <View style={styles.summit}>
          <Svg width={width} height={130} style={StyleSheet.absoluteFill}>
            <Polygon points={`0,130 ${width * 0.28},50 ${width * 0.42},85 ${width * 0.62},10 ${width},130`} fill="rgba(255,255,255,0.07)" />
            <Polygon points={`${width * 0.62},10 ${width * 0.55},38 ${width * 0.6},32 ${width * 0.64},44 ${width * 0.69},34`} fill="rgba(255,255,255,0.3)" />
          </Svg>
          <View style={[styles.flag, journey.summit && styles.flagDone]}>
            <MaterialCommunityIcons name="flag-variant" size={30} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.summitTitle}>Cume: pronto(a) para o objetivo</Text>
            <Text style={styles.summitText}>{goal ? goal.targetRole || goal.title : 'Defina seu objetivo para saber qual é o seu cume.'}</Text>
            <Text style={styles.summitNote}>Prontidão estimada pelo app ao concluir os 6 níveis. Não substitui promoção ou certificação.</Text>
          </View>
        </View>

        {ordered.map((l, v) => (
          <View
            key={l.name}
            onLayout={(e) => {
              if (l.index !== journey.current || didScroll.current) return;
              didScroll.current = true;
              const y = e.nativeEvent.layout.y;
              setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 220), animated: false }), 0);
            }}
          >
            <LevelRow level={l} current={journey.current} summit={journey.summit} isBottom={v === ordered.length - 1} avatar={av} delay={40 * (ordered.length - v)} />
          </View>
        ))}
        <Text style={styles.note}>
          Os níveis são iguais para qualquer cargo: eles garantem que você passe por todas as ferramentas do app. O XP é a sua pontuação ao longo do caminho.
        </Text>
      </ScrollView>
    </View>
  );
}

type RowProps = { level: JourneyLevel; current: number; summit: boolean; isBottom: boolean; avatar: ReturnType<typeof parseAvatar>; delay: number };

function LevelRow({ level: l, current, summit, isBottom, avatar, delay }: RowProps) {
  const isCurrent = !summit && l.index === current;
  const reached = summit || l.index <= current;
  const lineAbove = summit || l.index < current;
  return (
    <Animated.View entering={FadeIn.delay(delay).duration(260)} style={styles.levelRow}>
      <View style={styles.rail}>
        <View style={[styles.line, lineAbove ? styles.lineDone : styles.lineTodo]} />
        <View style={[styles.node, l.done ? styles.nodeDone : isCurrent ? styles.nodeCurrent : styles.nodeLocked]}>
          {isCurrent ? (
            <Avatar archetype={avatar?.archetype} tone={avatar?.tone} size={46} />
          ) : l.done ? (
            <MaterialCommunityIcons name="check-bold" size={24} color={colors.white} />
          ) : (
            <MaterialCommunityIcons name={l.icon as never} size={22} color={colors.muted} />
          )}
        </View>
        {!isBottom && <View style={[styles.line, reached ? styles.lineDone : styles.lineTodo]} />}
      </View>
      <View style={[styles.card, isCurrent && styles.cardCurrent, !reached && { opacity: 0.75 }]}>
        <Text style={styles.levelNum}>NÍVEL {l.index + 1}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <MaterialCommunityIcons name={l.icon as never} size={18} color={reached ? colors.goldDark : colors.muted} />
          <Text style={styles.levelName}>{l.name}</Text>
        </View>
        <Text style={styles.chapter}>Capítulo: {l.chapter}</Text>
        <Text style={styles.about}>{l.about}</Text>
        <View style={styles.steps}>
          {l.steps.map((s) => {
            const can = Boolean(s.href) && !s.done && reached && !s.soon;
            return (
              <PressableScale key={s.id} onPress={() => can && s.href && router.push(s.href)} disabled={!can} accessibilityLabel={s.label} style={styles.step}>
                <MaterialCommunityIcons
                  name={(s.done ? 'check-circle' : s.soon ? 'lock-clock' : reached ? 'circle-outline' : 'lock-outline') as never}
                  size={16}
                  color={s.done ? colors.growth : reached && !s.soon ? colors.gold : 'rgba(255,255,255,0.45)'}
                />
                <Text style={[styles.stepText, s.done && styles.stepDone]}>
                  {s.label}
                  {s.soon ? ' · em breve' : ''}
                </Text>
                {can && <MaterialCommunityIcons name="chevron-right" size={16} color={colors.gold} />}
              </PressableScale>
            );
          })}
        </View>
        {isCurrent && <Text style={styles.here}>VOCÊ ESTÁ AQUI</Text>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 24, color: colors.white },
  subtitle: { fontFamily: fonts.bodyMedium, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  summit: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 44, paddingBottom: 12, minHeight: 130 },
  flag: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 3, borderColor: 'rgba(251,191,36,0.5)' },
  flagDone: { backgroundColor: colors.gold, borderColor: '#FEF3C7' },
  summitTitle: { fontFamily: fonts.heading, fontSize: 16, color: colors.gold },
  summitText: { fontFamily: fonts.headingBold, fontSize: 14, color: colors.white, marginTop: 2 },
  summitNote: { fontFamily: fonts.body, fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 4, lineHeight: 15 },
  levelRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 14 },
  rail: { width: 60, alignItems: 'center' },
  line: { width: 6, flexGrow: 1, minHeight: 18, borderRadius: 3 },
  lineDone: { backgroundColor: colors.growth },
  lineTodo: { backgroundColor: 'rgba(255,255,255,0.15)' },
  node: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  nodeDone: { backgroundColor: colors.growth, borderColor: '#BBF7D0' },
  nodeLocked: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.25)' },
  nodeCurrent: { backgroundColor: colors.white, borderColor: colors.gold, borderWidth: 4 },
  card: { flex: 1, marginVertical: 10, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  cardCurrent: { backgroundColor: 'rgba(251,191,36,0.12)', borderColor: 'rgba(251,191,36,0.6)' },
  levelNum: { fontFamily: fonts.headingBold, fontSize: 10, letterSpacing: 1.5, color: 'rgba(255,255,255,0.55)' },
  levelName: { fontFamily: fonts.heading, fontSize: 17, color: colors.white, marginTop: 2 },
  chapter: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.gold, marginTop: 2 },
  about: { fontFamily: fonts.body, fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 4, lineHeight: 17 },
  steps: { marginTop: 8, gap: 2 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  stepText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.white },
  stepDone: { color: 'rgba(255,255,255,0.6)', textDecorationLine: 'line-through' },
  here: { fontFamily: fonts.headingBold, fontSize: 10, letterSpacing: 1.5, color: colors.gold, marginTop: 8 },
  note: { fontFamily: fonts.body, fontSize: 12, color: 'rgba(255,255,255,0.55)', textAlign: 'center', paddingHorizontal: 28, marginTop: 16, lineHeight: 17 },
});
