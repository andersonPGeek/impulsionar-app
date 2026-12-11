import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { maskMonth, parseMonth, Sheet } from '@/components/Sheet';
import type { PortfolioInput, PortfolioItem, PortfolioKind } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const PORTFOLIO_KINDS: { id: PortfolioKind; label: string; icon: string; color: string }[] = [
  { id: 'experiencia', label: 'Experiência', icon: 'briefcase-outline', color: '#2563EB' },
  { id: 'projeto', label: 'Projeto', icon: 'rocket-launch-outline', color: colors.purple },
  { id: 'resultado', label: 'Resultado', icon: 'star-circle-outline', color: colors.goldDark },
  { id: 'formacao', label: 'Formação', icon: 'school-outline', color: '#0D9488' },
  { id: 'reconhecimento', label: 'Reconhecimento', icon: 'trophy-outline', color: '#DB2777' },
];
const kindOf = (k: PortfolioKind) => PORTFOLIO_KINDS.find((x) => x.id === k)!;
const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });

/** Portfólio e linha do tempo profissional (F06). */
export default function Portfolio() {
  const insets = useSafeAreaInsets();
  const { backend, addPortfolio, reload } = useGame();
  const [items, setItems] = useState<PortfolioItem[] | null>(null);
  const [filter, setFilter] = useState<PortfolioKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await backend.listPortfolio());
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

  const remove = async (id: string) => {
    try {
      await backend.deletePortfolio(id);
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const list = (items ?? []).filter((i) => !filter || i.kind === filter);
  // Agrupa por ano (início, ou fim, ou data de registro).
  const year = (i: PortfolioItem) => (i.startDate ?? i.endDate ?? i.createdAt).slice(0, 4);
  const years = [...new Set(list.map(year))];

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Portfólio" subtitle="Seus projetos, resultados e reconhecimentos, com números e evidências." />
        <View style={styles.body}>
          <GameButton title="Adicionar ao portfólio" icon={<MaterialCommunityIcons name="plus" size={20} color={colors.white} />} onPress={() => setAdding(true)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip label="Todos" selected={!filter} onPress={() => setFilter(null)} />
            {PORTFOLIO_KINDS.filter((k) => (items ?? []).some((i) => i.kind === k.id) || (k.id !== 'experiencia' && k.id !== 'formacao')).map((k) => (
              <Chip key={k.id} label={k.label} icon={k.icon} selected={filter === k.id} onPress={() => setFilter(k.id)} />
            ))}
          </ScrollView>
          {error && <Text style={styles.error}>{error}</Text>}
          {!items && <ActivityIndicator color={colors.growth} />}
          {items && list.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Seu legado começa aqui</Text>
              <Text style={styles.emptyText}>Registre entregas com números sempre que puder. Ex.: “Reduzi o tempo de uma consulta de 30 para 2 segundos (−93%)”.</Text>
            </View>
          )}
          {years.map((y) => (
            <View key={y}>
              <Text style={styles.year}>{y}</Text>
              {list
                .filter((i) => year(i) === y)
                .map((i) => {
                  const k = kindOf(i.kind);
                  return (
                    <Animated.View key={i.id} entering={FadeIn.duration(220)} style={styles.row}>
                      <View style={styles.rail}>
                        <View style={[styles.dot, { backgroundColor: k.color }]}>
                          <MaterialCommunityIcons name={k.icon as never} size={16} color={colors.white} />
                        </View>
                        <View style={styles.line} />
                      </View>
                      <View style={styles.card}>
                        <View style={styles.cardHead}>
                          <Text style={[styles.kind, { color: k.color }]}>{k.label.toUpperCase()}</Text>
                          <PressableScale onPress={() => remove(i.id)} accessibilityLabel={`Remover ${i.title}`} style={{ padding: 2 }}>
                            <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.muted} />
                          </PressableScale>
                        </View>
                        <Text style={styles.title}>{i.title}</Text>
                        {(i.organization || i.startDate || i.endDate) && (
                          <Text style={styles.meta}>
                            {[i.organization, i.startDate ? `${monthYear(i.startDate)} – ${i.endDate ? monthYear(i.endDate) : 'atual'}` : i.endDate ? monthYear(i.endDate) : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        )}
                        {i.description && <Text style={styles.text}>{i.description}</Text>}
                        {i.result && (
                          <Text style={styles.result}>
                            <MaterialCommunityIcons name="chart-line" size={13} color={colors.growthDark} /> {i.result}
                          </Text>
                        )}
                        {i.skills.length > 0 && (
                          <View style={styles.skills}>
                            {i.skills.map((s) => (
                              <Text key={s} style={styles.skill}>
                                {s}
                              </Text>
                            ))}
                          </View>
                        )}
                        <View style={styles.cardFoot}>
                          <Text style={styles.status}>Autodeclarado</Text>
                          {i.evidenceUrl && (
                            <PressableScale onPress={() => WebBrowser.openBrowserAsync(i.evidenceUrl!)} accessibilityLabel="Abrir evidência" style={styles.evidence}>
                              <MaterialCommunityIcons name="link-variant" size={14} color={colors.deepOcean} />
                              <Text style={styles.evidenceText}>Evidência</Text>
                            </PressableScale>
                          )}
                        </View>
                      </View>
                    </Animated.View>
                  );
                })}
            </View>
          ))}
        </View>
      </ScrollView>
      {adding && (
        <AddItem
          onClose={() => setAdding(false)}
          onSave={async (i) => {
            await addPortfolio(i);
            setAdding(false);
            await load();
          }}
        />
      )}
    </View>
  );
}

function AddItem({ onClose, onSave }: { onClose: () => void; onSave: (i: PortfolioInput) => Promise<void> }) {
  const [kind, setKind] = useState<PortfolioKind>('resultado');
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState('');
  const [skills, setSkills] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if ((start && !parseMonth(start)) || (end && !parseMonth(end))) return setErr('Use datas no formato MM/AAAA, ex.: 03/2025.');
    if (url && !/^https?:\/\//.test(url.trim())) return setErr('O link da evidência precisa começar com http:// ou https://');
    setBusy(true);
    setErr(null);
    try {
      await onSave({
        kind,
        title: title.trim(),
        organization: org.trim() || null,
        startDate: parseMonth(start),
        endDate: parseMonth(end),
        description: description.trim() || null,
        result: result.trim() || null,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12),
        evidenceUrl: url.trim() || null,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="Adicionar ao portfólio" onClose={onClose}>
      <View style={styles.skills}>
        {PORTFOLIO_KINDS.filter((k) => k.id !== 'experiencia' && k.id !== 'formacao').map((k) => (
          <Chip key={k.id} label={k.label} icon={k.icon} selected={kind === k.id} onPress={() => setKind(k.id)} />
        ))}
      </View>
      <Text style={styles.hint}>Cargos e formação acadêmica ficam na Trajetória.</Text>
      <Field label="Título" placeholder="Ex.: Otimização do relatório de vendas" value={title} onChangeText={setTitle} maxLength={120} />
      <Field label="Empresa ou instituição (opcional)" placeholder="Ex.: Acme" value={org} onChangeText={setOrg} maxLength={120} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Início" placeholder="MM/AAAA" value={start} onChangeText={(v) => setStart(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Fim" placeholder="MM/AAAA ou vazio" value={end} onChangeText={(v) => setEnd(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
        </View>
      </View>
      <Field label="O que você fez" placeholder="Contexto e sua contribuição" value={description} onChangeText={setDescription} multiline maxLength={2000} />
      <Field label="Resultado (com números, se tiver)" placeholder="Ex.: consulta de 30 s para 2 s (−93%)" value={result} onChangeText={setResult} maxLength={500} />
      <Field label="Competências (separadas por vírgula)" placeholder="Ex.: SQL, Comunicação" value={skills} onChangeText={setSkills} />
      <Field label="Link de evidência (opcional)" placeholder="https://" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" />
      <Text style={styles.hint}>Não publique dados internos, de clientes ou segredos da empresa.</Text>
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton title="Salvar · +20 XP" loading={busy} disabled={title.trim().length < 3} onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  empty: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  year: { fontFamily: fonts.heading, fontSize: 18, color: colors.deepOcean, marginVertical: 6 },
  row: { flexDirection: 'row', gap: 10 },
  rail: { width: 30, alignItems: 'center' },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, width: 3, backgroundColor: colors.border, marginVertical: 2 },
  card: { flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, padding: 12, gap: 4, marginBottom: 12, ...shadow.card },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kind: { fontFamily: fonts.headingBold, fontSize: 10, letterSpacing: 1.5 },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  result: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.growthDark },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  skill: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.deepOcean, backgroundColor: colors.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  status: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  evidence: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  evidenceText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
