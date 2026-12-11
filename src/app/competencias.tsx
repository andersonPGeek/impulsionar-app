import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { Competency, CompetencyMap, CompetencyStatus, CompetencySuggestion, EvidenceSource } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const SOURCE: Record<EvidenceSource, { label: string; icon: string }> = {
  diario: { label: 'Diário', icon: 'notebook-edit' },
  portfolio: { label: 'Portfólio', icon: 'briefcase-check' },
  feedback: { label: 'Feedback', icon: 'message-star-outline' },
  umum: { label: 'Conversa 1:1', icon: 'account-voice' },
  leitura: { label: 'Leitura', icon: 'book-open-variant' },
  swot: { label: 'SWOT (forças)', icon: 'head-lightbulb' },
  experiencia: { label: 'Experiência', icon: 'briefcase-variant' },
  formacao: { label: 'Formação', icon: 'school' },
};
const STATUS: Record<CompetencyStatus, { label: string; color: string; bg: string }> = {
  sem_evidencia: { label: 'Sem evidência', color: colors.muted, bg: colors.soft },
  em_desenvolvimento: { label: 'Em desenvolvimento', color: colors.goldDark, bg: '#FEF3C7' },
  evidenciada: { label: 'Evidenciada', color: colors.growthDark, bg: '#DCFCE7' },
};
const IMPORTANCE = ['', 'Diferencial', 'Importante', 'Essencial'];
const GROUPS: { status: CompetencyStatus; title: string; hint: string }[] = [
  { status: 'sem_evidencia', title: 'Seu gap: ainda sem evidência', hint: 'O cargo pede e você ainda não mostrou. É aqui que a trilha vai te levar.' },
  { status: 'em_desenvolvimento', title: 'Em desenvolvimento', hint: 'Você já tem evidência. Mais registros de tipos diferentes deixam a competência evidenciada.' },
  { status: 'evidenciada', title: 'Evidenciadas', hint: 'Competências do cargo que você já mostrou com consistência.' },
];
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Competências do cargo-meta (habilidades e comportamentos) e o gap até ele (F08). */
export default function Competencias() {
  const insets = useSafeAreaInsets();
  const { backend, reload, decideEvidence } = useGame();
  const [map, setMap] = useState<CompetencyMap | null>(null);
  const [suggestions, setSuggestions] = useState<CompetencySuggestion[]>([]);
  const [busy, setBusy] = useState<'perfil' | 'analisar' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [skillCount, setSkillCount] = useState<Map<string, number>>(new Map());

  const load = useCallback(async () => {
    try {
      const [m, s, pf, jr] = await Promise.all([backend.competencyMap(), backend.listSuggestions(), backend.listPortfolio().catch(() => []), backend.listJournal().catch(() => [])]);
      setMap(m);
      setSuggestions(s);
      const count = new Map<string, number>();
      for (const k of [...pf.flatMap((i) => i.skills), ...jr.flatMap((j) => j.skills)]) {
        const name = k.trim();
        if (name) count.set(name, (count.get(name) ?? 0) + 1);
      }
      setSkillCount(count);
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
    setBusy('perfil');
    setError(null);
    try {
      await backend.ensureCompetencyProfile();
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const analyze = async () => {
    setBusy('analisar');
    setError(null);
    setNotice(null);
    try {
      const r = await backend.analyzeEvidence();
      setNotice(
        r.analyzed === 0
          ? 'Nenhum registro novo para analisar. Registre no diário, portfólio ou feedbacks e volte aqui.'
          : r.suggested === 0
            ? `Analisei ${r.analyzed} registro(s), mas nenhum mostra claramente uma competência do cargo. Detalhe ações e resultados nos próximos registros.`
            : `Analisei ${r.analyzed} registro(s) e encontrei ${r.suggested} possível(is) evidência(s). Confirme abaixo só o que for verdade.`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const decide = async (id: string, accept: boolean) => {
    setSuggestions((s) => s.filter((x) => x.id !== id));
    try {
      await decideEvidence(id, accept);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      load();
    }
  };

  const remove = async (id: string) => {
    try {
      await backend.removeEvidence(id);
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const comps = map?.competencies ?? [];
  const byKey = new Map(comps.map((c) => [c.key, c]));
  const withEvidence = comps.filter((c) => c.status !== 'sem_evidencia').length;
  const evidenced = comps.filter((c) => c.status === 'evidenciada').length;
  const pct = comps.length ? Math.round(((withEvidence + evidenced) / (comps.length * 2)) * 100) : 0;
  const mySkills = [...skillCount.entries()]
    .map(([name, count]) => ({
      name,
      count,
      match: comps.some((c) => norm(c.name).includes(norm(name)) || norm(name).includes(norm(c.name)) || c.indicators.some((i) => norm(i).includes(norm(name)))),
    }))
    .sort((a, b) => Number(b.match) - Number(a.match) || b.count - a.count);
  const role = map?.profile?.roleLabel ?? map?.goal?.targetRole ?? map?.goal?.title ?? 'seu cargo-meta';

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Minhas competências" subtitle="O que o cargo-meta pede, o que você já mostrou e a diferença entre os dois." />
        <View style={styles.body}>
          {error && <Text style={styles.error}>{error}</Text>}
          {!map && <ActivityIndicator color={colors.growth} />}

          {map && !map.goal && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Primeiro, o seu norte</Text>
              <Text style={styles.emptyText}>As competências vêm do cargo que você quer alcançar. Defina seu objetivo e o cargo-meta.</Text>
              <GameButton title="Definir objetivo" onPress={() => router.push('/objetivo')} />
            </View>
          )}

          {map?.goal && !map.profile && (
            <View style={styles.card}>
              <View style={styles.aiRow}>
                <MaterialCommunityIcons name="creation" size={22} color={colors.purple} />
                <Text style={styles.cardTitle}>Descobrir o que “{map.goal.targetRole || map.goal.title}” exige</Text>
              </View>
              <Text style={styles.text}>
                A IA monta a lista de habilidades técnicas e comportamentos que o mercado costuma pedir para esse cargo. Depois, suas evidências do dia a dia mostram onde você já está e o que falta.
              </Text>
              <GameButton title={busy === 'perfil' ? 'Analisando o cargo…' : 'Descobrir competências'} variant="primary" loading={busy === 'perfil'} disabled={busy !== null} onPress={generate} />
            </View>
          )}

          {map?.profile && (
            <>
              <Animated.View entering={FadeIn.duration(220)} style={styles.hero}>
                <Text style={styles.heroLabel}>CARGO-META</Text>
                <Text style={styles.heroTitle}>{role}</Text>
                {map.profile.summary && <Text style={styles.heroText}>{map.profile.summary}</Text>}
                <View style={styles.meter}>
                  <View style={[styles.meterFill, { width: `${pct}%` }]} />
                </View>
                <View style={styles.compare}>
                  <View style={styles.compareBox}>
                    <Text style={styles.compareNum}>{comps.length}</Text>
                    <Text style={styles.compareLabel}>o cargo pede</Text>
                  </View>
                  <View style={styles.compareBox}>
                    <Text style={[styles.compareNum, { color: colors.growthLight }]}>{withEvidence}</Text>
                    <Text style={styles.compareLabel}>você já mostrou</Text>
                  </View>
                  <View style={styles.compareBox}>
                    <Text style={[styles.compareNum, { color: colors.gold }]}>{comps.length - withEvidence}</Text>
                    <Text style={styles.compareLabel}>seu gap</Text>
                  </View>
                </View>
                <Text style={styles.heroText}>
                  {comps.filter((c) => c.kind === 'habilidade').length} habilidades técnicas e {comps.filter((c) => c.kind === 'comportamento').length} comportamentos · {evidenced} já evidenciada{evidenced === 1 ? '' : 's'}
                </Text>
                <Text style={styles.heroSmall}>
                  {map.profile.source === 'exemplo' ? 'Lista de exemplo (modo demonstração)' : 'Lista gerada por IA para este cargo'} · não é nota de proficiência
                </Text>
              </Animated.View>

              <GameButton
                title={busy === 'analisar' ? 'Lendo seus registros…' : 'Buscar evidências nos meus registros'}
                icon={busy ? undefined : <MaterialCommunityIcons name="magnify-scan" size={20} color={colors.white} />}
                loading={busy === 'analisar'}
                disabled={busy !== null}
                onPress={analyze}
              />
              <Text style={styles.hint}>
                A IA lê trajetória, formação, diário, portfólio, feedbacks, conversas 1:1, leituras e as forças da SWOT. Árvore da Vida, fraquezas e ameaças nunca são analisadas.
              </Text>
              {notice && <Text style={styles.notice}>{notice}</Text>}

              {suggestions.length > 0 && (
                <View style={{ gap: 10 }}>
                  <Text style={styles.section}>Confirme suas evidências ({suggestions.length})</Text>
                  {suggestions.map((s) => {
                    const c = byKey.get(s.competencyKey);
                    return (
                      <Animated.View key={s.id} entering={FadeIn.duration(200)} style={[styles.card, styles.suggestion]}>
                        <Text style={styles.compTag}>{c?.name ?? s.competencyKey}</Text>
                        <SourceLine kind={s.sourceKind} title={s.sourceTitle} />
                        {s.rationale && <Text style={styles.text}>{s.rationale}</Text>}
                        <View style={styles.actions}>
                          <PressableScale haptic onPress={() => decide(s.id, true)} accessibilityLabel={`Confirmar evidência de ${c?.name ?? ''}`} style={[styles.pill, styles.pillYes]}>
                            <MaterialCommunityIcons name="check" size={16} color={colors.white} />
                            <Text style={[styles.pillText, { color: colors.white }]}>Confirmar</Text>
                          </PressableScale>
                          <PressableScale onPress={() => decide(s.id, false)} accessibilityLabel="Não é isso" style={styles.pill}>
                            <Text style={styles.pillText}>Não é isso</Text>
                          </PressableScale>
                        </View>
                      </Animated.View>
                    );
                  })}
                </View>
              )}

              {GROUPS.map((g) => {
                const list = comps.filter((c) => c.status === g.status).sort((a, b) => b.importance - a.importance);
                if (!list.length) return null;
                return (
                  <View key={g.status} style={{ gap: 10 }}>
                    <Text style={styles.section}>
                      {g.title} ({list.length})
                    </Text>
                    <Text style={styles.hint}>{g.hint}</Text>
                    {list.map((c) => (
                      <CompetencyCard key={c.key} c={c} open={open === c.key} onToggle={() => setOpen(open === c.key ? null : c.key)} onRemove={remove} />
                    ))}
                  </View>
                );
              })}

              <View style={{ gap: 10 }}>
                <Text style={styles.section}>Suas habilidades nos registros</Text>
                <Text style={styles.hint}>O que você mesmo citou no diário e no portfólio. As marcadas em verde também aparecem no que o cargo pede.</Text>
                {mySkills.length === 0 ? (
                  <Text style={styles.text}>Ainda não há habilidades citadas. Ao registrar no diário ou no portfólio, preencha o campo de competências.</Text>
                ) : (
                  <View style={styles.chips}>
                    {mySkills.map((k) => (
                      <Text key={k.name} style={[styles.skill, k.match && styles.skillMatch]}>
                        {k.name}
                        {k.count > 1 ? ` ×${k.count}` : ''}
                      </Text>
                    ))}
                  </View>
                )}
              </View>

              <Text style={styles.hint}>
                Evidenciada = 3 ou mais evidências confirmadas, de pelo menos 2 tipos de registro e com uma prática (leitura sozinha mostra estudo, não domínio). Tudo continua autodeclarado até ter validação de outra pessoa.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function SourceLine({ kind, title }: { kind: EvidenceSource; title: string | null }) {
  const s = SOURCE[kind];
  return (
    <View style={styles.source}>
      <MaterialCommunityIcons name={s.icon as never} size={15} color={colors.deepOceanLight} />
      <Text style={styles.sourceText} numberOfLines={2}>
        <Text style={{ fontFamily: fonts.bodySemi }}>{s.label}: </Text>
        {title ?? ''}
      </Text>
    </View>
  );
}

function CompetencyCard({ c, open, onToggle, onRemove }: { c: Competency; open: boolean; onToggle: () => void; onRemove: (id: string) => void }) {
  const st = STATUS[c.status];
  return (
    <View style={styles.card}>
      <PressableScale onPress={onToggle} accessibilityLabel={`${c.name}: ${st.label}`} accessibilityState={{ expanded: open }} style={{ gap: 8 }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.kind}>{c.kind === 'habilidade' ? 'HABILIDADE TÉCNICA' : 'COMPORTAMENTO'}</Text>
            <Text style={styles.cardTitle}>{c.name}</Text>
          </View>
          <Text style={[styles.badge, { color: st.color, backgroundColor: st.bg }]}>{st.label}</Text>
        </View>
        <View style={styles.rowBetween}>
          <View style={styles.dots}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.dot, i < Math.min(c.confirmed, 3) && { backgroundColor: c.status === 'evidenciada' ? colors.growth : colors.gold }]} />
            ))}
            <Text style={styles.meta}>
              {c.confirmed} evidência(s) · {IMPORTANCE[c.importance]}
            </Text>
          </View>
          <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
        </View>
      </PressableScale>
      {open && (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 8, marginTop: 4 }}>
          <Text style={styles.text}>{c.description}</Text>
          {c.indicators.length > 0 && (
            <View style={styles.indicators}>
              <Text style={styles.label}>Como mostrar no dia a dia</Text>
              {c.indicators.map((i) => (
                <Text key={i} style={styles.text}>
                  • {i}
                </Text>
              ))}
            </View>
          )}
          {c.evidence.map((e) => (
            <View key={e.id} style={styles.evidence}>
              <View style={{ flex: 1, gap: 2 }}>
                <SourceLine kind={e.sourceKind} title={e.sourceTitle} />
                {e.rationale && <Text style={styles.meta}>{e.rationale}</Text>}
              </View>
              <PressableScale onPress={() => onRemove(e.id)} accessibilityLabel="Remover evidência" style={{ padding: 4 }}>
                <MaterialCommunityIcons name="close" size={16} color={colors.muted} />
              </PressableScale>
            </View>
          ))}
          <PressableScale onPress={() => router.push('/diario/novo' as Href)} accessibilityLabel={`Registrar no diário algo sobre ${c.name}`} style={styles.link}>
            <MaterialCommunityIcons name="notebook-plus-outline" size={16} color={colors.growthDark} />
            <Text style={styles.linkText}>Registrar no diário uma situação com {c.name.toLowerCase()}</Text>
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  notice: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.deepOcean, backgroundColor: '#E0ECF8', padding: 10, borderRadius: radius.md, lineHeight: 19 },
  empty: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 8, ...shadow.card },
  suggestion: { borderWidth: 1.5, borderColor: '#E9D5FF' },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  hero: { backgroundColor: colors.deepOcean, borderRadius: radius.lg, padding: 16, gap: 8, ...shadow.card },
  heroLabel: { fontFamily: fonts.bodySemi, fontSize: 11, letterSpacing: 1, color: colors.growthLight },
  heroTitle: { fontFamily: fonts.heading, fontSize: 20, color: colors.white },
  heroText: { fontFamily: fonts.body, fontSize: 13, color: '#D6E4F2', lineHeight: 19 },
  heroSmall: { fontFamily: fonts.body, fontSize: 11, color: '#9FB6CF' },
  meter: { height: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden', marginTop: 4 },
  meterFill: { height: '100%', borderRadius: 99, backgroundColor: colors.growth },
  section: { fontFamily: fonts.headingBold, fontSize: 16, color: colors.deepOcean, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  badge: { fontFamily: fonts.bodySemi, fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginLeft: 4 },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
  indicators: { backgroundColor: colors.soft, borderRadius: radius.md, padding: 10, gap: 4 },
  evidence: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  source: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  sourceText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.deepOcean },
  compTag: { alignSelf: 'flex-start', fontFamily: fonts.bodySemi, fontSize: 12, color: colors.purple, backgroundColor: '#F3E8FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, backgroundColor: colors.soft },
  pillYes: { backgroundColor: colors.growthDark },
  pillText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean },
  kind: { fontFamily: fonts.bodySemi, fontSize: 10, letterSpacing: 0.8, color: colors.muted },
  compare: { flexDirection: 'row', gap: 8, marginTop: 4 },
  compareBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: radius.md, padding: 10, gap: 2 },
  compareNum: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  compareLabel: { fontFamily: fonts.body, fontSize: 11, color: '#D6E4F2', lineHeight: 15 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skill: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, overflow: 'hidden' },
  skillMatch: { backgroundColor: '#DCFCE7', borderColor: '#86EFAC', color: colors.growthDark },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  linkText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.growthDark, flex: 1 },
});
