import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingParticles } from '@/components/FloatingParticles';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import type { Competency, CompetencyMap, Education } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { LEVELS } from '@/lib/labels';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

const IMPORTANCE = ['', 'Diferencial', 'Importante', 'Essencial'];
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Aba Formação: o que estudar para fechar o gap do cargo-meta, com metas de estudo e cursos. */
export default function Formacao() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard: d, reload, addMilestone } = useGame();
  const [map, setMap] = useState<CompetencyMap | null>(null);
  const [studying, setStudying] = useState<Education[]>([]);
  const [goalSkills, setGoalSkills] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, edu, ms] = await Promise.all([backend.competencyMap(), backend.listEducation().catch(() => []), backend.listMilestones().catch(() => [])]);
      setMap(m);
      setStudying(edu.filter((e) => e.status === 'cursando'));
      setGoalSkills(new Set(ms.filter((x) => x.status !== 'concluida' && x.skill).map((x) => norm(x.skill!))));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMap((m) => m ?? { goal: null, profile: null, competencies: [], pending: 0 });
    }
  }, [backend]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      await backend.ensureCompetencyProfile();
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const createStudyGoal = async (c: Competency) => {
    setError(null);
    try {
      await addMilestone({
        title: `Desenvolver ${c.name}`.slice(0, 120),
        criterion: (c.indicators[0] ? `Registrar uma evidência: ${c.indicators[0]}` : `Registrar uma entrega concreta que mostre ${c.name}`).slice(0, 300),
        skill: c.name.slice(0, 60),
      });
      setGoalSkills((s) => new Set(s).add(norm(c.name)));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const role = map?.profile?.roleLabel ?? d?.goal?.targetRole ?? d?.goal?.title;
  const comps = map?.competencies ?? [];
  const gap = comps.filter((c) => c.status === 'sem_evidencia');
  const dev = comps.filter((c) => c.status === 'em_desenvolvimento');
  const done = comps.filter((c) => c.status === 'evidenciada');
  // Prioridade: sem evidência antes de em desenvolvimento; dentro de cada grupo, as mais importantes.
  const priorities = [...gap, ...dev].sort((a, b) => Number(a.status !== 'sem_evidencia') - Number(b.status !== 'sem_evidencia') || b.importance - a.importance);

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.growth} />}>
        <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <FloatingParticles count={6} height={200} />
          <View style={styles.heroRow}>
            <View style={styles.heroIcon}>
              <MaterialCommunityIcons name="school" size={26} color={colors.deepOcean} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Formação</Text>
              <Text style={styles.heroSub} numberOfLines={2}>
                {role ? `Estude o que falta para ${role}` : 'Feche seus gaps com estudo e prática'}
              </Text>
            </View>
          </View>
          {comps.length > 0 && (
            <View style={styles.stats}>
              <Stat value={gap.length} label="no gap" color={colors.gold} />
              <Stat value={dev.length} label="em desenvolvimento" color={colors.growthLight} />
              <Stat value={done.length} label="evidenciadas" color={colors.white} />
            </View>
          )}
        </LinearGradient>

        <View style={styles.body}>
          {!map && <ActivityIndicator color={colors.growth} style={{ marginTop: 24 }} />}
          {error && <Text style={styles.error}>{error}</Text>}

          {map && !d?.goal && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Primeiro, seu norte</Text>
              <Text style={styles.cardText}>A formação é montada a partir do cargo que você quer alcançar: estudamos o que ele pede e você ainda não mostrou.</Text>
              <GameButton title="Definir objetivo" icon="flag-variant" onPress={() => router.push('/objetivo')} />
            </View>
          )}

          {map && d?.goal && !map.profile && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Descubra o que estudar</Text>
              <Text style={styles.cardText}>A IA lista as habilidades e comportamentos que {role} exige. Depois, a Formação mostra o seu gap e por onde começar.</Text>
              <GameButton title={busy ? 'Gerando…' : 'Descobrir competências'} icon="bullseye-arrow" loading={busy} onPress={generate} />
            </View>
          )}

          {map?.profile && priorities.length === 0 && (
            <View style={[styles.card, { alignItems: 'center' }]}>
              <MaterialCommunityIcons name="trophy-award" size={36} color={colors.goldDark} />
              <Text style={styles.cardTitle}>Todas as competências evidenciadas</Text>
              <Text style={[styles.cardText, { textAlign: 'center' }]}>Você já mostrou tudo o que {role} pede. Continue registrando para manter seu currículo vivo.</Text>
            </View>
          )}

          {priorities.length > 0 && (
            <>
              <View>
                <Text style={styles.section}>Suas prioridades de estudo</Text>
                <Text style={styles.sectionHint}>O que o cargo pede e você ainda não mostrou, das mais importantes para as diferenciais.</Text>
              </View>
              {priorities.map((c, i) => {
                const isOpen = open === c.key;
                const hasGoal = goalSkills.has(norm(c.name));
                return (
                  <Animated.View key={c.key} entering={FadeIn.delay(30 * i).duration(220)} style={styles.comp}>
                    <PressableScale onPress={() => setOpen(isOpen ? null : c.key)} accessibilityLabel={c.name} style={styles.compHead}>
                      <View style={[styles.compIcon, { backgroundColor: c.kind === 'habilidade' ? '#DBEAFE' : '#FCE7F3' }]}>
                        <MaterialCommunityIcons name={c.kind === 'habilidade' ? 'tools' : 'account-heart'} size={20} color={c.kind === 'habilidade' ? '#2563EB' : '#DB2777'} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.compName}>{c.name}</Text>
                        <Text style={styles.compMeta}>
                          {c.kind === 'habilidade' ? 'Habilidade' : 'Comportamento'} · {IMPORTANCE[c.importance]}
                        </Text>
                      </View>
                      <View style={[styles.pill, c.status === 'sem_evidencia' ? { backgroundColor: '#FEF3C7' } : { backgroundColor: '#DCFCE7' }]}>
                        <Text style={[styles.pillText, { color: c.status === 'sem_evidencia' ? colors.goldDark : colors.growthDark }]}>
                          {c.status === 'sem_evidencia' ? 'Gap' : `${c.confirmed} evid.`}
                        </Text>
                      </View>
                      <MaterialCommunityIcons name={isOpen ? 'chevron-up' : 'chevron-down'} size={22} color={colors.muted} />
                    </PressableScale>
                    {isOpen && (
                      <View style={{ gap: 10 }}>
                        <Text style={styles.cardText}>{c.description}</Text>
                        {c.indicators.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={styles.label}>Como praticar e mostrar</Text>
                            {c.indicators.map((ind) => (
                              <View key={ind} style={{ flexDirection: 'row', gap: 6 }}>
                                <MaterialCommunityIcons name="check-circle-outline" size={16} color={colors.growthDark} style={{ marginTop: 2 }} />
                                <Text style={[styles.cardText, { flex: 1 }]}>{ind}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                        <View style={styles.courses}>
                          <MaterialCommunityIcons name="play-box-multiple" size={18} color={colors.deepOceanLight} />
                          <Text style={[styles.cardText, { flex: 1, color: colors.deepOcean }]}>Cursos recomendados para esta competência chegam em breve, das plataformas parceiras.</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          <PressableScale
                            haptic={!hasGoal}
                            disabled={hasGoal}
                            onPress={() => createStudyGoal(c)}
                            accessibilityLabel={hasGoal ? 'Meta já criada' : `Criar meta para ${c.name}`}
                            style={[styles.action, hasGoal && { backgroundColor: '#DCFCE7' }]}
                          >
                            <MaterialCommunityIcons name={hasGoal ? 'check' : 'flag-plus'} size={16} color={hasGoal ? colors.growthDark : colors.white} />
                            <Text style={[styles.actionText, hasGoal && { color: colors.growthDark }]}>{hasGoal ? 'Meta no seu plano' : 'Criar meta de estudo'}</Text>
                          </PressableScale>
                          <PressableScale onPress={() => router.push('/mentor')} accessibilityLabel="Perguntar ao Mentor" style={styles.actionGhost}>
                            <MaterialCommunityIcons name="robot-happy-outline" size={16} color={colors.deepOcean} />
                            <Text style={[styles.actionText, { color: colors.deepOcean }]}>Perguntar ao Mentor</Text>
                          </PressableScale>
                        </View>
                      </View>
                    )}
                  </Animated.View>
                );
              })}
            </>
          )}

          {map && (
            <>
              <View style={{ marginTop: 6 }}>
                <Text style={styles.section}>Estudando agora</Text>
                <Text style={styles.sectionHint}>Cursos e formações em andamento. Ao concluir, registre na Trajetória.</Text>
              </View>
              {studying.map((e) => (
                <PressableScale key={e.id ?? e.course} onPress={() => router.push('/trajetoria?aba=formacao' as Href)} accessibilityLabel={e.course} style={styles.study}>
                  <View style={[styles.compIcon, { backgroundColor: '#DCFCE7' }]}>
                    <MaterialCommunityIcons name="book-education" size={20} color={colors.growthDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.compName}>{e.course}</Text>
                    <Text style={styles.compMeta}>
                      {e.institution} · {LEVELS.find((l) => l.id === e.level)?.label ?? e.level}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
                </PressableScale>
              ))}
              <PressableScale onPress={() => router.push('/trajetoria?aba=formacao' as Href)} accessibilityLabel="Registrar formação" style={styles.add}>
                <MaterialCommunityIcons name="plus-circle" size={20} color={colors.growthDark} />
                <Text style={styles.addText}>{studying.length ? 'Registrar outra formação' : 'Registrar um curso ou formação'}</Text>
              </PressableScale>

              <View style={styles.note}>
                <MaterialCommunityIcons name="information-outline" size={18} color={colors.muted} />
                <Text style={styles.noteText}>
                  Concluir um curso mostra estudo, não domínio. A competência fica evidenciada quando você também registra prática: no diário, no portfólio ou com feedbacks.
                </Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', gap: 14 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.growthLight, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  heroSub: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, paddingVertical: 10, alignItems: 'center' },
  statValue: { fontFamily: fonts.heading, fontSize: 22 },
  statLabel: { fontFamily: fonts.bodyMedium, fontSize: 11, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  body: { padding: 16, gap: 12 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.danger },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 18, gap: 10, ...shadow.card },
  cardTitle: { fontFamily: fonts.headingBold, fontSize: 17, color: colors.deepOcean },
  cardText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, lineHeight: 20 },
  section: { fontFamily: fonts.headingBold, fontSize: 17, color: colors.deepOcean },
  sectionHint: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  comp: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, gap: 10, ...shadow.card, shadowOpacity: 0.07 },
  compHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  compIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  compName: { fontFamily: fonts.headingSemi, fontSize: 15, color: colors.deepOcean },
  compMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  pill: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontFamily: fonts.bodySemi, fontSize: 11 },
  label: { fontFamily: fonts.headingSemi, fontSize: 13, color: colors.deepOcean },
  courses: { flexDirection: 'row', gap: 8, backgroundColor: '#E0ECF8', borderRadius: radius.lg, padding: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.growthDark, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  actionGhost: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  actionText: { fontFamily: fonts.headingSemi, fontSize: 13, color: colors.white },
  study: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, ...shadow.card, shadowOpacity: 0.07 },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.growth, borderRadius: radius.xl, padding: 14 },
  addText: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.growthDark },
  note: { flexDirection: 'row', gap: 8, padding: 4 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
});
