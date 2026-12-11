import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { FloatingParticles } from '@/components/FloatingParticles';
import { JourneyMap, type JourneyStep } from '@/components/JourneyMap';
import { MissionCard, type Mission } from '@/components/MissionCard';
import { PressableScale } from '@/components/PressableScale';
import { RadarCard } from '@/components/RadarCard';
import { MIN_SCORE, rankRadar } from '@/game/radarRank';
import { buildJourney } from '@/game/journey';
import { XPBar } from '@/components/XPBar';
import { XpGain } from '@/components/XpGain';
import { XpHistorySheet } from '@/components/XpHistorySheet';
import { parseAvatar } from '@/game/avatars';
import { ACHIEVEMENTS } from '@/game/catalog';
import { useGame } from '@/lib/game';
import { useSession } from '@/lib/session';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

const HORIZON: Record<string, string> = { '6_meses': 'em 6 meses', '1_ano': 'em 1 ano', '2_anos': 'em 2 anos', '5_anos': 'em 5 anos' };

export default function Inicio() {
  const insets = useSafeAreaInsets();
  const { demo } = useSession();
  const { dashboard, loading, error, reload, lastGain, radarAction } = useGame();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [openedAt] = useState(() => Date.now());

  if (loading && !dashboard) {
    return (
      <View style={[styles.center, { backgroundColor: colors.deepOcean }]}>
        <ActivityIndicator color={colors.growth} size="large" />
      </View>
    );
  }

  const d = dashboard;
  const profile = d?.profile;
  const first = (profile?.displayName ?? 'Explorador(a)').split(' ')[0];
  const go = (href: Href) => () => router.push(href);

  const onboarded = Boolean(profile?.onboarded);
  const hasGoal = Boolean(d?.goal);
  const journalCount = d?.journalCount ?? 0;

  // Mapa da jornada = capítulo do nível atual (cada nível leva a usar uma parte do app).
  const journey = buildJourney(d);
  const level = journey.levels[journey.current];
  const steps: JourneyStep[] = level.steps.map((s) => ({ ...s, onPress: s.href && !(s.id === 'perfil' && s.done) ? go(s.href) : undefined }));
  const next = steps.find((s) => !s.done && !s.soon);

  const missions: Mission[] = [
    { id: 'onb', title: 'O primeiro passo', description: 'Conte quem você é e o que busca', xp: 100, icon: 'flag-checkered', color: colors.growth, done: onboarded, onPress: go('/onboarding') },
    { id: 'goal', title: 'Norte definido', description: 'Defina seu objetivo de carreira', xp: 50, icon: 'target', color: colors.goldDark, done: hasGoal, onPress: go('/objetivo') },
    { id: 'diary', title: 'Registro do dia', description: 'Registre uma conquista, desafio ou aprendizado', xp: 20, icon: 'notebook-edit', color: '#3B82F6', onPress: go('/diario/novo') },
    { id: 'radar', title: 'Leitura do Radar', description: 'Leia e confirme uma novidade relevante', xp: 5, icon: 'radar', color: colors.purple, done: false, onPress: go('/radar' as Href) },
    { id: 'swot', title: 'Eu me conheço', description: d?.swotVersion != null ? 'Revise sua SWOT quando algo mudar' : 'Diagnóstico SWOT pessoal', xp: 60, icon: 'compass-rose', color: '#EC4899', done: d?.swotVersion != null, onPress: go('/swot' as Href) },
  ].sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)));

  const forYou = rankRadar(d?.radar ?? [], d)
    .filter((r) => !r.dismissed && !r.read && r.score >= MIN_SCORE)
    .slice(0, 3);

  const unlocked = ACHIEVEMENTS.filter((a) => d?.unlockedCodes.includes(a.code));
  const av = parseAvatar(profile?.avatar);

  // Resumo da semana (F17): últimos 7 dias.
  const weekAgo = openedAt - 7 * 24 * 3600 * 1000;
  const weekEvents = (d?.xpEvents ?? []).filter((e) => new Date(e.createdAt).getTime() >= weekAgo);
  const week = {
    xp: weekEvents.reduce((t, e) => t + e.xp, 0),
    diario: weekEvents.filter((e) => e.ruleCode === 'registro_diario_portfolio').length,
    leituras: weekEvents.filter((e) => e.ruleCode === 'leitura_relevante').length,
    conquistas: (d?.unlocked ?? []).filter((u) => new Date(u.unlockedAt).getTime() >= weekAgo).length,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.growth} />}
      >
        <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <FloatingParticles count={12} height={280} />
          <View style={styles.topRow}>
            <PressableScale haptic onPress={go(av ? '/perfil' : '/avatar')} accessibilityLabel={av ? 'Meu perfil' : 'Escolher avatar'} style={{ marginRight: 12 }}>
              <Avatar archetype={av?.archetype} tone={av?.tone} size={56} animated ring={colors.growth} />
              {!av && (
                <View style={styles.avatarPlus}>
                  <MaterialCommunityIcons name="plus" size={14} color={colors.white} />
                </View>
              )}
            </PressableScale>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.hello} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                Olá, {first}!
              </Text>
              <Text style={styles.helloSub} numberOfLines={1}>
                {profile?.jobTitle ? `${profile.jobTitle}${profile.area ? ` · ${profile.area}` : ''}` : 'Pronto para a missão de hoje?'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <StreakChip days={profile?.streakDays ?? 0} />
              <PressableScale haptic onPress={go('/perfil')} accessibilityLabel="Perfil e configurações" style={styles.avatar}>
                <MaterialCommunityIcons name="cog-outline" size={20} color={colors.white} />
              </PressableScale>
            </View>
          </View>
          <View style={styles.xpCard}>
            <PressableScale onPress={go('/niveis' as Href)} scaleTo={0.98} accessibilityLabel="Ver a trilha dos níveis">
              <XPBar xp={profile?.xp ?? 0} journey={journey} dark />
            </PressableScale>
            <View style={styles.xpHint}>
              <PressableScale haptic onPress={go('/niveis' as Href)} accessibilityLabel="Ver a trilha dos níveis" style={styles.xpLink}>
                <MaterialCommunityIcons name="image-filter-hdr" size={16} color={colors.gold} />
                <Text style={[styles.xpHintText, { color: colors.gold }]}>Trilha dos níveis</Text>
              </PressableScale>
              <PressableScale haptic onPress={() => setHistoryOpen(true)} accessibilityLabel="Ver de onde veio meu XP" style={styles.xpLink}>
                <Text style={styles.xpHintText}>De onde veio meu XP</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={colors.growthLight} />
              </PressableScale>
            </View>
            <XpGain gain={lastGain} />
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {demo && (
            <Animated.View entering={FadeIn} style={styles.demoBanner}>
              <MaterialCommunityIcons name="flask-outline" size={18} color={colors.purple} />
              <Text style={styles.demoText}>Modo demonstração: o progresso não é salvo.</Text>
            </Animated.View>
          )}
          {error && (
            <PressableScale onPress={reload} style={styles.error}>
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.danger} />
              <Text style={styles.errorText}>{error} Toque para tentar de novo.</Text>
            </PressableScale>
          )}

          {!onboarded && d && <StartCard onPress={go('/onboarding')} />}

          {onboarded && (
            <Animated.View entering={FadeInDown.duration(260)} style={styles.week}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MaterialCommunityIcons name="chart-bar" size={18} color={colors.growthDark} />
                <Text style={styles.weekTitle}>Sua semana</Text>
              </View>
              <View style={styles.weekRow}>
                <WeekStat value={`+${week.xp}`} label="XP" />
                <WeekStat value={String(week.diario)} label="registros" />
                <WeekStat value={String(week.leituras)} label="leituras" />
                <WeekStat value={String(week.conquistas)} label="conquistas" />
              </View>
              <Text style={styles.weekText}>
                {week.xp === 0
                  ? 'Semana começando! Uma missão rápida já coloca você em movimento.'
                  : week.xp >= 100
                    ? 'Semana forte! Você está construindo sua trajetória com consistência.'
                    : 'Bom ritmo! Mais um registro no diário esta semana faz diferença.'}
              </Text>
            </Animated.View>
          )}

          <SectionTitle icon="map-legend" title="Mapa da jornada" />
          <View style={styles.chapterRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <MaterialCommunityIcons name={(journey.summit ? 'image-filter-hdr' : level.icon) as never} size={16} color={colors.goldDark} />
              <Text style={styles.chapter}>{journey.summit ? 'Cume alcançado' : `Nível ${journey.current + 1} · ${level.chapter}`}</Text>
            </View>
            <Text style={styles.chapterCount}>{journey.summit ? 'tudo verde' : `${level.steps.filter((s) => s.done).length}/${level.steps.length}`}</Text>
          </View>
          {journey.summit ? (
            <Text style={styles.nextHint}>Você passou por toda a jornada e está pronto(a) para o seu objetivo{d?.goal?.targetRole ? `: ${d.goal.targetRole}` : ''}!</Text>
          ) : journey.waiting ? (
            <Text style={styles.nextHint}>Você fez tudo o que já está disponível neste nível. As missões com cadeado chegam nas próximas versões.</Text>
          ) : null}
          {next && (
            <Text style={styles.nextHint}>
              Próxima conquista: <Text style={{ fontFamily: fonts.headingBold, color: colors.deepOcean }}>{next.label}</Text>
            </Text>
          )}
          <JourneyMap steps={steps} />
          <Text style={styles.seeTrail} onPress={go('/niveis' as Href)}>
            Ver todos os níveis até o cume ›
          </Text>

          <SectionTitle icon="target" title="Meu objetivo" />
          {d?.goal ? (
            <PressableScale onPress={go('/objetivo')} style={styles.goal}>
              <LinearGradient colors={['#FEF3C7', '#FDE68A']} style={styles.goalIcon}>
                <MaterialCommunityIcons name="flag-variant" size={26} color={colors.goldDark} />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.goalTitle}>{d.goal.title}</Text>
                <Text style={styles.goalSub}>
                  {[d.goal.targetRole, d.goal.horizon ? HORIZON[d.goal.horizon] : null].filter(Boolean).join(' · ') || 'Toque para editar'}
                </Text>
              </View>
              <MaterialCommunityIcons name="pencil-outline" size={20} color={colors.muted} />
            </PressableScale>
          ) : (
            <PressableScale haptic onPress={go('/objetivo')} style={[styles.goal, styles.dashed]}>
              <MaterialCommunityIcons name="compass-outline" size={28} color={colors.deepOcean} />
              <View style={{ flex: 1 }}>
                <Text style={styles.goalTitle}>Defina seu norte</Text>
                <Text style={styles.goalSub}>Aonde você quer chegar? Vale +50 XP</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.deepOcean} />
            </PressableScale>
          )}

          <SectionTitle icon="lightning-bolt" title="Ações rápidas" />
          <View style={styles.grid}>
            <QuickAction i={0} icon="microphone" label="Diário" sub="Voz ou texto" colors={[colors.growthLight, colors.growthDark]} onPress={go('/diario/novo')} />
            <QuickAction i={1} icon="robot-happy" label="Mentor IA" sub="Tire dúvidas" colors={['#A78BFA', colors.purple]} onPress={go('/mentor')} />
            <QuickAction i={2} icon="school" label="Formação" sub="Feche gaps" colors={['#60A5FA', '#2563EB']} onPress={go('/formacao')} />
            <QuickAction i={3} icon="briefcase-variant" label="Vagas" sub="Oportunidades" colors={[colors.gold, colors.goldDark]} onPress={go('/oportunidades')} />
          </View>
          <PressableScale onPress={go('/diario' as Href)} style={styles.linkRow}>
            <MaterialCommunityIcons name="history" size={18} color={colors.deepOcean} />
            <Text style={styles.linkText}>Ver meu diário ({journalCount} registros)</Text>
          </PressableScale>

          <SectionTitle icon="sword-cross" title="Missões" />
          {missions.map((m, i) => (
            <MissionCard key={m.id} mission={m} index={i} />
          ))}

          <View style={styles.sectionRow}>
            <SectionTitle icon="radar" title="Radar Impulsionar" />
            <Text style={styles.seeAll} onPress={go('/radar' as Href)}>
              Ver tudo
            </Text>
          </View>
          {forYou.length === 0 ? (
            <PressableScale onPress={go('/radar?interesses=1' as Href)} style={[styles.goal, styles.dashed]} accessibilityLabel="Escolher interesses do Radar">
              <MaterialCommunityIcons name="tune-variant" size={28} color={colors.purple} />
              <Text style={[styles.goalSub, { flex: 1 }]}>
                Nenhuma novidade nova sobre seus interesses agora. Toque para ajustar os temas que você quer acompanhar.
              </Text>
            </PressableScale>
          ) : (
            forYou.map((item, i) => <RadarCard key={item.id} item={item} reason={item.reason} index={i} onAction={(a) => radarAction(item.id, a)} />)
          )}

          <View style={styles.sectionRow}>
            <SectionTitle icon="medal" title="Carteira de conquistas" />
            <Text style={styles.seeAll} onPress={go('/carteira')}>
              Ver todas
            </Text>
          </View>
          {unlocked.length === 0 ? (
            <Text style={styles.goalSub}>Suas medalhas aparecem aqui. Complete o primeiro passo para ganhar a primeira!</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }}>
              {unlocked.map((b, i) => (
                <Animated.View key={b.code} entering={FadeInRight.delay(80 * i).duration(260)}>
                  <PressableScale style={styles.badge} onPress={go('/carteira')}>
                    <LinearGradient colors={['#FDE68A', colors.gold]} style={styles.badgeCircle}>
                      <MaterialCommunityIcons name={b.icon as never} size={30} color={colors.deepOcean} />
                    </LinearGradient>
                    <Text style={styles.badgeName} numberOfLines={2}>
                      {b.name}
                    </Text>
                  </PressableScale>
                </Animated.View>
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>
      <XpHistorySheet visible={historyOpen} onClose={() => setHistoryOpen(false)} xp={profile?.xp ?? 0} events={d?.xpEvents ?? []} />
    </View>
  );
}

function WeekStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.weekValue}>{value}</Text>
      <Text style={styles.weekLabel}>{label}</Text>
    </View>
  );
}

function StartCard({ onPress }: { onPress: () => void }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!reduce) s.value = withRepeat(withSequence(withTiming(1.03, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View entering={FadeInDown.duration(260)} style={[style, { marginBottom: 8 }]}>
      <PressableScale haptic onPress={onPress} accessibilityRole="button" accessibilityLabel="Começar minha jornada">
        <LinearGradient colors={[colors.growthLight, colors.growthDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.start}>
          <MaterialCommunityIcons name="rocket-launch" size={40} color={colors.white} />
          <View style={{ flex: 1 }}>
            <Text style={styles.startTitle}>Comece sua jornada</Text>
            <Text style={styles.startSub}>4 perguntas rápidas · +100 XP e sua primeira medalha</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={30} color={colors.white} />
        </LinearGradient>
      </PressableScale>
    </Animated.View>
  );
}

function QuickAction({ i, icon, label, sub, colors: c, onPress }: { i: number; icon: string; label: string; sub: string; colors: readonly [string, string]; onPress: () => void }) {
  return (
    <Animated.View entering={FadeInDown.delay(60 * i).duration(260)} style={{ width: '48%' }}>
      <PressableScale haptic onPress={onPress} style={styles.quick} accessibilityLabel={label}>
        <LinearGradient colors={c} style={styles.quickIcon}>
          <MaterialCommunityIcons name={icon as never} size={24} color={colors.white} />
        </LinearGradient>
        <Text style={styles.quickTitle}>{label}</Text>
        <Text style={styles.quickText}>{sub}</Text>
      </PressableScale>
    </Animated.View>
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
      <Animated.View style={style}>
        <MaterialCommunityIcons name="fire" size={18} color="#F97316" />
      </Animated.View>
      <Text style={styles.streakText}>{days}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  hello: { fontFamily: fonts.heading, fontSize: 21, color: colors.white },
  helloSub: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  xpCard: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  avatarPlus: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.growth, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.deepOcean },
  xpHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  xpLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 },
  xpHintText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.growthLight },
  week: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 4, ...shadow.card },
  weekTitle: { fontFamily: fonts.heading, fontSize: 16, color: colors.deepOcean },
  weekRow: { flexDirection: 'row', marginTop: 12 },
  weekValue: { fontFamily: fonts.heading, fontSize: 20, color: colors.growthDark },
  weekLabel: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  weekText: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 10, lineHeight: 19 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(251,191,36,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  streakText: { fontFamily: fonts.heading, color: colors.gold, fontSize: 16 },
  body: { padding: 20 },
  demoBanner: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FAF5FF', borderRadius: radius.md, padding: 10, marginBottom: 14 },
  demoText: { fontFamily: fonts.bodyMedium, color: colors.purple, fontSize: 13, flex: 1 },
  error: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FEF2F2', borderRadius: radius.md, padding: 12, marginBottom: 14 },
  errorText: { fontFamily: fonts.bodyMedium, color: colors.danger, fontSize: 13, flex: 1 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, padding: 18, ...shadow.glow },
  startTitle: { fontFamily: fonts.heading, fontSize: 19, color: colors.white },
  startSub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  sectionText: { fontFamily: fonts.heading, fontSize: 19, color: colors.deepOcean },
  seeAll: { fontFamily: fonts.bodySemi, color: colors.growthDark, fontSize: 14, paddingBottom: 12, paddingLeft: 12 },
  seeTrail: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.purple, textAlign: 'right', marginTop: 4 },
  chapterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chapter: { fontFamily: fonts.headingBold, fontSize: 13, color: colors.purple },
  chapterCount: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  nextHint: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow.card },
  dashed: { borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', shadowOpacity: 0, elevation: 0 },
  goalIcon: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  goalTitle: { fontFamily: fonts.headingBold, fontSize: 16, color: colors.deepOcean },
  goalSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  quick: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow.card },
  quickIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  quickTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  quickText: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, alignSelf: 'flex-start', padding: 4 },
  linkText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.deepOcean },
  badge: { width: 96, alignItems: 'center' },
  badgeCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white, ...shadow.card },
  badgeName: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean, textAlign: 'center', marginTop: 8 },
});
