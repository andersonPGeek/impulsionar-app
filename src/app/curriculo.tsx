import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ACHIEVEMENTS } from '@/game/catalog';
import type { PortfolioItem } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { cvHtml, exportPdf } from '@/lib/pdf';
import { colors, fonts, radius, shadow } from '@/theme';

const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
const period = (i: PortfolioItem) => (i.startDate ? `${monthYear(i.startDate)} – ${i.endDate ? monthYear(i.endDate) : 'atual'}` : i.endDate ? monthYear(i.endDate) : '');

/** Currículo vivo (F14): montado com perfil, objetivo, portfólio, competências e medalhas; exporta em PDF. */
export default function Curriculo() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard: d, reload } = useGame();
  const [items, setItems] = useState<PortfolioItem[] | null>(null);
  const [journalSkills, setJournalSkills] = useState<string[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState<'pdf' | 'resumo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, j] = await Promise.all([backend.listPortfolio(), backend.listJournal()]);
      setItems(p);
      setJournalSkills(j.flatMap((e) => e.skills));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setItems([]);
    }
  }, [backend]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const p = d?.profile;
  const text = summary ?? p?.cvSummary ?? '';
  const headline = [p?.jobTitle, p?.area].filter(Boolean).join(' · ') || 'Profissional';
  const goal = d?.goal ? [d.goal.title, d.goal.targetRole].filter(Boolean).join(' · ') : null;
  // Competências mais citadas primeiro (portfólio + diário).
  const counts = new Map<string, number>();
  [...(items ?? []).flatMap((i) => i.skills), ...journalSkills].forEach((s) => {
    const k = s.trim();
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  const skills = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 20);
  const medals = ACHIEVEMENTS.filter((a) => d?.unlockedCodes.includes(a.code));
  const sections: { title: string; list: PortfolioItem[] }[] = [
    { title: 'Experiência', list: (items ?? []).filter((i) => i.kind === 'experiencia') },
    { title: 'Projetos e resultados', list: (items ?? []).filter((i) => ['projeto', 'resultado', 'reconhecimento'].includes(i.kind)) },
    { title: 'Formação', list: (items ?? []).filter((i) => i.kind === 'formacao') },
  ];

  const saveSummary = async () => {
    setBusy('resumo');
    try {
      await backend.setCvSummary(text);
      await reload();
      setSummary(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const pdf = async () => {
    setBusy('pdf');
    setError(null);
    try {
      await exportPdf(
        cvHtml({ name: p?.displayName ?? '', headline, summary: text || null, goal, items: items ?? [], skills, medals: medals.map((m) => ({ name: m.name, category: m.category })) }),
        { title: 'Meu currículo' },
      );
    } catch (e) {
      setError(`Não foi possível gerar o PDF: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Currículo vivo" subtitle="Atualizado sozinho com o que você registra no app." />
        <View style={styles.body}>
          <GameButton title="Baixar em PDF" loading={busy === 'pdf'} icon={<MaterialCommunityIcons name="file-pdf-box" size={20} color={colors.white} />} onPress={pdf} />
          {error && <Text style={styles.error}>{error}</Text>}
          {!items ? (
            <ActivityIndicator color={colors.growth} />
          ) : (
            <View style={styles.paper}>
              <Text style={styles.name}>{p?.displayName}</Text>
              <Text style={styles.headline}>{headline}</Text>
              <View style={styles.bar} />

              <Text style={styles.section}>RESUMO</Text>
              <Field placeholder="Escreva 2 ou 3 frases sobre você, seus pontos fortes e o que busca." value={text} onChangeText={setSummary} multiline maxLength={1200} />
              {summary !== null && summary !== (p?.cvSummary ?? '') && (
                <GameButton title="Salvar resumo" variant="primary" loading={busy === 'resumo'} onPress={saveSummary} />
              )}

              {goal && (
                <>
                  <Text style={styles.section}>OBJETIVO</Text>
                  <Text style={styles.text}>{goal}</Text>
                </>
              )}

              {sections.map((s) =>
                s.list.length ? (
                  <View key={s.title}>
                    <Text style={styles.section}>{s.title.toUpperCase()}</Text>
                    {s.list.map((i) => (
                      <View key={i.id} style={styles.item}>
                        <View style={styles.row}>
                          <Text style={styles.itemTitle}>{i.title}</Text>
                          <Text style={styles.period}>{period(i)}</Text>
                        </View>
                        {i.organization && <Text style={styles.org}>{i.organization}</Text>}
                        {i.description && <Text style={styles.text}>{i.description}</Text>}
                        {i.result && <Text style={styles.result}>Resultado: {i.result}</Text>}
                      </View>
                    ))}
                  </View>
                ) : null,
              )}
              {(items ?? []).length === 0 && (
                <PressableScale onPress={() => router.push('/portfolio' as Href)} accessibilityLabel="Abrir portfólio" style={styles.cta}>
                  <MaterialCommunityIcons name="briefcase-plus-outline" size={20} color={colors.purple} />
                  <Text style={styles.ctaText}>Adicione experiências e resultados no Portfólio para preencher seu currículo.</Text>
                </PressableScale>
              )}

              {skills.length > 0 && (
                <>
                  <Text style={styles.section}>COMPETÊNCIAS</Text>
                  <View style={styles.chips}>
                    {skills.map((s) => (
                      <Text key={s} style={styles.chip}>
                        {s}
                      </Text>
                    ))}
                  </View>
                </>
              )}
              {medals.length > 0 && (
                <>
                  <Text style={styles.section}>CONQUISTAS NA PLATAFORMA</Text>
                  <View style={styles.chips}>
                    {medals.map((m) => (
                      <Text key={m.code} style={[styles.chip, styles.medal]}>
                        🏅 {m.name}
                      </Text>
                    ))}
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  paper: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 18, gap: 8, ...shadow.card },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepOcean },
  headline: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  bar: { height: 3, backgroundColor: colors.growth, borderRadius: 2, marginVertical: 4 },
  section: { fontFamily: fonts.headingBold, fontSize: 11, letterSpacing: 1.5, color: colors.growthDark, marginTop: 10 },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  item: { gap: 2, marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemTitle: { flex: 1, fontFamily: fonts.headingBold, fontSize: 14, color: colors.deepOcean },
  period: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  org: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  result: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.growthDark },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  medal: { borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#F3E8FF', padding: 12, borderRadius: radius.md, marginTop: 8 },
  ctaText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.purple },
});
