import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { FloatingParticles } from '@/components/FloatingParticles';
import { PressableScale } from '@/components/PressableScale';
import { parseAvatar } from '@/game/avatars';
import { ACHIEVEMENTS } from '@/game/catalog';
import { buildJourney } from '@/game/journey';
import { useGame } from '@/lib/game';
import { certificateHtml, exportPdf } from '@/lib/pdf';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

type Card = { id: string; title: string; text: string; icon: string; color: string; bg: string; href?: Href; badge?: string; done?: boolean };

/** Aba Carreira (spec 3): perfil, objetivo, plano de evolução, autoconhecimento, diário e conquistas. */
export default function Carreira() {
  const insets = useSafeAreaInsets();
  const { dashboard: d, reload, backend } = useGame();
  const p = d?.profile;
  const journey = buildJourney(d);
  const lv = journey.levels[journey.current];
  const level = { icon: journey.summit ? 'flag-variant' : lv.icon, name: journey.summit ? 'Cume: pronto(a) para o objetivo' : `Nível ${journey.current + 1} · ${lv.name}` };
  const av = parseAvatar(p?.avatar);
  const medals = d?.unlockedCodes.length ?? 0;

  // Perfil 360° (F02): o quanto da base de carreira já está preenchida.
  const checks = [
    { label: 'Dados básicos', ok: Boolean(p?.onboarded), href: '/onboarding' as Href },
    { label: 'Avatar', ok: Boolean(av), href: '/avatar' as Href },
    { label: 'Objetivo', ok: Boolean(d?.goal), href: '/objetivo' as Href },
    { label: 'Trajetória', ok: (d?.counts.experiences ?? 0) > 0, href: '/trajetoria' as Href },
    { label: 'Formação', ok: (d?.counts.education ?? 0) > 0, href: '/trajetoria?aba=formacao' as Href },
    { label: 'SWOT', ok: d?.swotVersion != null, href: '/swot' as Href },
    { label: 'Primeira meta', ok: (d?.milestones.open ?? 0) + (d?.milestones.done ?? 0) > 0, href: '/metas' as Href },
    { label: 'Diário', ok: (d?.journalCount ?? 0) > 0, href: '/diario/novo' as Href },
    { label: 'Interesses', ok: (p?.radarTopics.length ?? 0) > 0, href: '/radar?interesses=1' as Href },
  ];
  const [issuing, setIssuing] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const issue = async () => {
    setIssuing(true);
    setCertError(null);
    try {
      const snap = await backend.issueCertificate();
      await exportPdf(certificateHtml(snap, journey.summit ? 'Cume: pronto(a) para o objetivo' : `${journey.current + 1} · ${lv.name}`), {
        landscape: true,
        title: 'Certificado ImpulsionAR',
      });
    } catch (e) {
      setCertError(`Não foi possível gerar o certificado: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setIssuing(false);
    }
  };

  const pct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const nextCheck = checks.find((c) => !c.ok);

  const cards: Card[] = [
    {
      id: 'objetivo',
      title: 'Objetivo',
      text: d?.goal ? d.goal.title : 'Defina seu norte',
      icon: 'flag-variant',
      color: colors.goldDark,
      bg: '#FEF3C7',
      href: '/objetivo',
      done: Boolean(d?.goal),
    },
    {
      id: 'trajetoria',
      title: 'Trajetória',
      text: d?.counts.experiences || d?.counts.education ? `${d.counts.experiences} cargos · ${d.counts.education} formações` : 'Cargos, empresas e formação',
      icon: 'timeline-text',
      color: '#2563EB',
      bg: '#DBEAFE',
      href: '/trajetoria' as Href,
      done: Boolean(d?.counts.experiences && d?.counts.education),
    },
    {
      id: 'competencias',
      title: 'Minhas competências',
      text: d?.competency.hasProfile ? `${d.competency.withEvidence} de ${d.competency.total} com evidência` : 'Você x cargo-meta: o gap',
      icon: 'bullseye-arrow',
      color: colors.purple,
      bg: '#F3E8FF',
      href: '/competencias' as Href,
      badge: d?.competency.evidenced ? `${d.competency.evidenced} evidenciadas` : undefined,
    },
    {
      id: 'metas',
      title: 'Plano de evolução',
      text: d?.milestones.open ? `${d.milestones.open} meta${d.milestones.open > 1 ? 's' : ''} em andamento` : 'Crie metas com critério de sucesso',
      icon: 'map-marker-path',
      color: '#16A34A',
      bg: '#DCFCE7',
      href: '/metas',
      badge: d?.milestones.done ? `${d.milestones.done} concluídas` : undefined,
    },
    {
      id: 'swot',
      title: 'Eu me conheço',
      text: d?.swotVersion != null ? `SWOT versão ${d.swotVersion}` : 'Sua SWOT pessoal',
      icon: 'head-lightbulb',
      color: '#DB2777',
      bg: '#FCE7F3',
      href: '/swot',
      done: d?.swotVersion != null,
    },
    { id: 'diario', title: 'Diário', text: `${d?.journalCount ?? 0} registros`, icon: 'notebook-edit', color: '#7C3AED', bg: '#EDE9FE', href: '/diario' as Href },
    { id: 'carteira', title: 'Conquistas', text: `${medals} de ${ACHIEVEMENTS.length} medalhas`, icon: 'medal', color: colors.goldDark, bg: '#FEF3C7', href: '/carteira' },
    { id: 'portfolio', title: 'Portfólio', text: d?.counts.portfolio ? `${d.counts.portfolio} itens na linha do tempo` : 'Projetos, resultados e experiências', icon: 'briefcase-check', color: '#2563EB', bg: '#DBEAFE', href: '/portfolio' as Href },
    { id: 'feedbacks', title: 'Feedbacks e 1:1', text: d?.counts.feedbacks || d?.counts.oneOnOnes ? `${d.counts.feedbacks} feedbacks · ${d.counts.oneOnOnes} conversas` : 'Reconhecimentos e conversas', icon: 'message-star', color: '#0D9488', bg: '#CCFBF1', href: '/feedbacks' as Href },
    { id: 'curriculo', title: 'Currículo vivo', text: 'Sempre atualizado, em PDF', icon: 'file-account', color: colors.deepOcean, bg: '#E0ECF8', href: '/curriculo' as Href },
    { id: 'arvore', title: 'Árvore da Vida', text: 'Bem-estar privado, só seu', icon: 'tree', color: '#16A34A', bg: '#DCFCE7', href: '/arvore' as Href },
    { id: 'niveis', title: 'Trilha dos níveis', text: journey.summit ? 'Você chegou ao cume' : `Nível ${journey.current + 1} de 6 · faltam ${journey.remaining} missões`, icon: 'image-filter-hdr', color: colors.purple, bg: '#F3E8FF', href: '/niveis' as Href },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.soft }} contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.growth} />}>
      <StatusBar style="light" />
      <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <FloatingParticles count={8} height={240} />
        <View style={styles.heroRow}>
          <PressableScale haptic onPress={() => router.push('/perfil')} accessibilityLabel="Meu perfil">
            <Avatar archetype={av?.archetype} tone={av?.tone} size={64} ring={colors.growth} />
          </PressableScale>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {p?.displayName ?? 'Minha carreira'}
            </Text>
            <Text style={styles.role} numberOfLines={1}>
              {p?.jobTitle ? `${p.jobTitle}${p.area ? ` · ${p.area}` : ''}` : (p?.area ?? 'Complete seu perfil')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <MaterialCommunityIcons name={level.icon as never} size={14} color={colors.gold} />
              <Text style={styles.level}>{level.name}</Text>
            </View>
          </View>
        </View>
        <View style={styles.stats}>
          <Stat value={`${p?.xp ?? 0}`} label="XP" />
          <Stat value={`${medals}`} label="medalhas" />
          <Stat value={`${p?.streakDays ?? 0}`} label="dias seguidos" />
        </View>
      </LinearGradient>

      <View style={styles.body}>
        <Animated.View entering={FadeIn.duration(250)} style={styles.profileCard}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>Perfil de carreira</Text>
            <Text style={styles.pct}>{pct}%</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct}%` }]} />
          </View>
          <View style={styles.checks}>
            {checks.map((c) => (
              <PressableScale key={c.label} onPress={() => !c.ok && router.push(c.href)} accessibilityLabel={c.label} style={[styles.check, c.ok && styles.checkOk]}>
                <MaterialCommunityIcons name={c.ok ? 'check-circle' : 'circle-outline'} size={14} color={c.ok ? colors.growthDark : colors.muted} />
                <Text style={[styles.checkText, c.ok && { color: colors.growthDark }]}>{c.label}</Text>
              </PressableScale>
            ))}
          </View>
          {nextCheck && <Text style={styles.next}>Próximo passo: {nextCheck.label.toLowerCase()}</Text>}
        </Animated.View>

        <PressableScale haptic onPress={issue} disabled={issuing} accessibilityLabel="Gerar certificado oficial em PDF" style={styles.certBtn}>
          <LinearGradient colors={['#0B2B4C', '#0D3B68']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={styles.certIcon}>
            {issuing ? <ActivityIndicator color={colors.deepOcean} /> : <MaterialCommunityIcons name="certificate" size={26} color={colors.deepOcean} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.certTitle}>Certificado oficial</Text>
            <Text style={styles.certText}>PDF com todas as suas medalhas e números da trajetória</Text>
          </View>
          <MaterialCommunityIcons name="download" size={22} color={colors.gold} />
        </PressableScale>
        {certError && <Text style={styles.certError}>{certError}</Text>}

        <View style={styles.grid}>
          {cards.map((c, i) => (
            <Animated.View key={c.id} entering={FadeIn.delay(40 * i).duration(250)} style={{ width: '48%', flexGrow: 1 }}>
              <PressableScale haptic onPress={() => c.href && router.push(c.href)} accessibilityLabel={c.title} style={styles.card}>
                <View style={styles.row}>
                  <View style={[styles.icon, { backgroundColor: c.bg }]}>
                    <MaterialCommunityIcons name={c.icon as never} size={22} color={c.color} />
                  </View>
                  {c.done && <MaterialCommunityIcons name="check-decagram" size={18} color={colors.growthDark} />}
                  {c.badge && <Text style={styles.badge}>{c.badge}</Text>}
                </View>
                <Text style={styles.title}>{c.title}</Text>
                <Text style={styles.text} numberOfLines={2}>
                  {c.text}
                </Text>
              </PressableScale>
            </Animated.View>
          ))}
        </View>

      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  role: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  level: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.gold, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  statValue: { fontFamily: fonts.heading, fontSize: 18, color: colors.white },
  statLabel: { fontFamily: fonts.body, fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  body: { padding: 20, gap: 14 },
  profileCard: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 10, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontFamily: fonts.heading, fontSize: 16, color: colors.deepOcean },
  pct: { fontFamily: fonts.heading, fontSize: 16, color: colors.growthDark },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.growth, borderRadius: 4 },
  checks: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, backgroundColor: colors.soft },
  checkOk: { backgroundColor: '#DCFCE7' },
  checkText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  next: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 6, minHeight: 124, ...shadow.card },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.growthDark, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  text: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
  certBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, padding: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.gold },
  certIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  certTitle: { fontFamily: fonts.heading, fontSize: 16, color: colors.white },
  certText: { fontFamily: fonts.body, fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  certError: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.danger, textAlign: 'center' },
  section: { fontFamily: fonts.heading, fontSize: 16, color: colors.deepOcean, marginTop: 4 },
});
