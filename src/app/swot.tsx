import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { QUADRANTS, diffSwot, type QuadrantInfo } from '@/game/swot';
import type { Swot, SwotInput, SwotItem, SwotQuadrant } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const EMPTY: SwotInput = { strengths: [], weaknesses: [], opportunities: [], threats: [], reflection: '' };
const MAX_ITEMS = 8;

/** "Eu me conheço" (F03): SWOT pessoal guiada, com prioridades, ligações e histórico de versões. */
export default function SwotScreen() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard, saveSwot } = useGame();
  const [versions, setVersions] = useState<Swot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<SwotInput | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setVersions(await backend.listSwot());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setVersions([]);
    }
  }, [backend]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const latest = versions?.[0] ?? null;
  const ctx = { goal: dashboard?.goal?.title, area: dashboard?.profile.area };

  const start = () => {
    setDraft(
      latest
        ? { strengths: [...latest.strengths], weaknesses: [...latest.weaknesses], opportunities: [...latest.opportunities], threats: [...latest.threats], reflection: '' }
        : { ...EMPTY },
    );
    setStep(0);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await saveSwot(draft);
      setDraft(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  // ---------------- Edição guiada (um quadrante por vez + revisão)
  if (draft) {
    const q = QUADRANTS[step];
    const isReview = step === QUADRANTS.length;
    const setItems = (id: SwotQuadrant, items: SwotItem[]) => setDraft((d) => (d ? { ...d, [id]: items } : d));
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.soft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
          <ScreenHeader title={isReview ? 'Revisão' : q.title} subtitle={isReview ? 'Confira sua matriz antes de salvar.' : q.subtitle} />
          <View style={styles.progress}>
            {[...QUADRANTS, null].map((x, i) => (
              <View key={x?.id ?? 'rev'} style={[styles.progressDot, { backgroundColor: i <= step ? (x?.color ?? colors.growth) : colors.border }]} />
            ))}
          </View>
          <Animated.View key={step} entering={FadeIn.duration(220)} style={styles.body}>
            {isReview ? (
              <>
                <Matrix swot={draft} />
                <Field
                  label="Reflexão (opcional)"
                  placeholder="O que você percebeu fazendo essa análise?"
                  value={draft.reflection ?? ''}
                  onChangeText={(t) => setDraft((d) => (d ? { ...d, reflection: t } : d))}
                  multiline
                  maxLength={1000}
                />
                <PrivacyNote />
                {error && <Text style={styles.error}>{error}</Text>}
                <GameButton title={latest ? 'Salvar nova versão' : 'Concluir diagnóstico · +60 XP'} loading={saving} onPress={save} />
              </>
            ) : (
              <QuadrantEditor q={q} ctx={ctx} items={draft[q.id]} onChange={(items) => setItems(q.id, items)} />
            )}
            <View style={styles.navRow}>
              <View style={{ flex: 1 }}>
                <GameButton title={step === 0 ? 'Cancelar' : 'Voltar'} variant="ghost" onPress={() => (step === 0 ? setDraft(null) : setStep((s) => s - 1))} />
              </View>
              {!isReview && (
                <View style={{ flex: 1 }}>
                  <GameButton title="Próximo" disabled={draft[q.id].length === 0} onPress={() => setStep((s) => s + 1)} />
                </View>
              )}
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ---------------- Visão geral
  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Eu me conheço" subtitle="Sua análise SWOT pessoal: forças, pontos a desenvolver, oportunidades e ameaças." />
        <View style={styles.body}>
          {!versions ? (
            <ActivityIndicator color={colors.growth} style={{ marginTop: 24 }} />
          ) : !latest ? (
            <Animated.View entering={FadeIn.duration(250)} style={styles.intro}>
              <View style={styles.introIcon}>
                <MaterialCommunityIcons name="head-lightbulb" size={36} color={colors.deepOcean} />
              </View>
              <Text style={styles.introTitle}>Missão: diagnóstico de carreira</Text>
              <Text style={styles.introText}>
                Em 4 etapas curtas você mapeia o que te impulsiona e o que pode te travar. Leva uns 5 minutos e você pode revisar quando quiser.
              </Text>
              <View style={styles.rewardRow}>
                <Reward icon="star-four-points" text="+60 XP" />
                <Reward icon="medal" text="Medalha Eu me conheço" />
              </View>
              <PrivacyNote />
              {error && <Text style={styles.error}>{error}</Text>}
              <GameButton title="Começar diagnóstico" onPress={start} />
            </Animated.View>
          ) : (
            <>
              <View style={styles.versionRow}>
                <Text style={styles.versionText}>
                  Versão {latest.version} · {new Date(latest.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <Matrix swot={latest} />
              {latest.reflection ? (
                <View style={styles.reflection}>
                  <Text style={styles.reflectionLabel}>Sua reflexão</Text>
                  <Text style={styles.reflectionText}>{latest.reflection}</Text>
                </View>
              ) : null}
              <PrivacyNote />
              <GameButton title="Revisar minha SWOT" variant="primary" onPress={start} />
              {versions.length > 1 && <History versions={versions} />}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function QuadrantEditor({ q, ctx, items, onChange }: { q: QuadrantInfo; ctx: { goal?: string | null; area?: string | null }; items: SwotItem[]; onChange: (i: SwotItem[]) => void }) {
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const has = (t: string) => items.some((i) => i.text.toLowerCase() === t.toLowerCase());
  const add = (t: string) => {
    const v = t.trim();
    if (!v || has(v) || items.length >= MAX_ITEMS) return;
    onChange([...items, { text: v.slice(0, 200), priority: 2, link: '' }]);
    setText('');
  };
  const update = (i: number, patch: Partial<SwotItem>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  return (
    <>
      <View style={[styles.qHead, { backgroundColor: q.bg }]}>
        <View style={[styles.qLetter, { backgroundColor: q.color }]}>
          <MaterialCommunityIcons name={q.icon as never} size={22} color={colors.white} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          {q.questions(ctx).map((t) => (
            <Text key={t} style={styles.question}>
              • {t}
            </Text>
          ))}
        </View>
      </View>
      {q.private && (
        <View style={styles.privateTag}>
          <MaterialCommunityIcons name="lock" size={14} color={colors.muted} />
          <Text style={styles.privateText}>Privado: só você vê. Não é uma previsão, é um ponto de partida.</Text>
        </View>
      )}

      <View style={styles.addRow}>
        <View style={{ flex: 1 }}>
          <Field placeholder="Escreva um item" value={text} onChangeText={setText} onSubmitEditing={() => add(text)} returnKeyType="done" maxLength={200} />
        </View>
        <PressableScale haptic onPress={() => add(text)} disabled={!text.trim() || items.length >= MAX_ITEMS} accessibilityLabel="Adicionar item" style={[styles.addBtn, { backgroundColor: q.color }]}>
          <MaterialCommunityIcons name="plus" size={24} color={colors.white} />
        </PressableScale>
      </View>

      <View style={styles.suggestions}>
        {q.suggestions
          .filter((s) => !has(s))
          .map((s) => (
            <PressableScale key={s} onPress={() => add(s)} accessibilityLabel={`Adicionar ${s}`} style={styles.suggestion}>
              <Text style={styles.suggestionText}>+ {s}</Text>
            </PressableScale>
          ))}
      </View>

      {items.map((it, i) => (
        <View key={it.text} style={styles.item}>
          <View style={styles.itemRow}>
            <Text style={styles.itemText}>{it.text}</Text>
            <PressableScale onPress={() => onChange(items.filter((_, j) => j !== i))} accessibilityLabel={`Remover ${it.text}`} style={styles.iconBtn}>
              <MaterialCommunityIcons name="close" size={18} color={colors.muted} />
            </PressableScale>
          </View>
          <View style={styles.itemRow}>
            <View style={styles.stars}>
              <Text style={styles.prioLabel}>Prioridade</Text>
              {[1, 2, 3].map((p) => (
                <PressableScale key={p} haptic onPress={() => update(i, { priority: p as 1 | 2 | 3 })} accessibilityLabel={`Prioridade ${p}`} style={{ padding: 2 }}>
                  <MaterialCommunityIcons name={p <= it.priority ? 'star' : 'star-outline'} size={20} color={p <= it.priority ? colors.gold : colors.border} />
                </PressableScale>
              ))}
            </View>
            <PressableScale onPress={() => setExpanded(expanded === i ? null : i)} accessibilityLabel={q.linkLabel} style={styles.linkBtn}>
              <MaterialCommunityIcons name={it.link ? 'link-variant' : 'link-variant-plus'} size={16} color={q.color} />
              <Text style={[styles.linkBtnText, { color: q.color }]}>{it.link ? 'Ligado' : 'Ligar'}</Text>
            </PressableScale>
          </View>
          {expanded === i ? (
            <TextInput
              style={styles.linkInput}
              placeholder={q.linkLabel}
              placeholderTextColor={colors.muted}
              value={it.link}
              onChangeText={(t) => update(i, { link: t })}
              maxLength={200}
              autoFocus
            />
          ) : it.link ? (
            <Text style={styles.linkText}>↳ {it.link}</Text>
          ) : null}
        </View>
      ))}
      <Text style={styles.count}>
        {items.length}/{MAX_ITEMS} itens{items.length === 0 ? ' · adicione ao menos 1 para continuar' : ''}
      </Text>
    </>
  );
}

function Matrix({ swot }: { swot: SwotInput }) {
  return (
    <View style={styles.matrix}>
      {QUADRANTS.map((q) => {
        const items = [...swot[q.id]].sort((a, b) => b.priority - a.priority);
        return (
          <View key={q.id} style={[styles.cell, { backgroundColor: q.bg }]}>
            <View style={styles.cellHead}>
              <MaterialCommunityIcons name={q.icon as never} size={16} color={q.color} />
              <Text style={[styles.cellTitle, { color: q.color }]} numberOfLines={1}>
                {q.title}
              </Text>
              {q.private && <MaterialCommunityIcons name="lock" size={12} color={q.color} />}
            </View>
            {items.slice(0, 5).map((it) => (
              <View key={it.text} style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-start' }}>
                <MaterialCommunityIcons name={it.priority === 3 ? 'star' : 'circle-small'} size={13} color={it.priority === 3 ? colors.goldDark : colors.muted} style={{ marginTop: 2 }} />
                <Text style={[styles.cellItem, { flex: 1 }]} numberOfLines={2}>
                  {it.text}
                </Text>
              </View>
            ))}
            {items.length > 5 && <Text style={styles.cellMore}>+{items.length - 5}</Text>}
          </View>
        );
      })}
    </View>
  );
}

function History({ versions }: { versions: Swot[] }) {
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Sua evolução</Text>
      {versions.slice(0, -1).map((v, i) => {
        const diffs = diffSwot(v, versions[i + 1]);
        return (
          <View key={v.version} style={styles.historyCard}>
            <Text style={styles.historyTitle}>
              Versão {v.version} · {new Date(v.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
            </Text>
            {diffs.length === 0 ? (
              <Text style={styles.historyLine}>Sem mudanças nos itens (só prioridades ou ligações).</Text>
            ) : (
              diffs.map((d) => (
                <View key={d.quadrant.id}>
                  <Text style={[styles.historyQ, { color: d.quadrant.color }]}>{d.quadrant.title}</Text>
                  {d.added.map((t) => (
                    <Text key={`+${t}`} style={styles.historyLine}>
                      <Text style={{ color: colors.growthDark }}>+ </Text>
                      {t}
                    </Text>
                  ))}
                  {d.removed.map((t) => (
                    <Text key={`-${t}`} style={[styles.historyLine, { textDecorationLine: 'line-through' }]}>
                      <Text style={{ color: colors.danger }}>− </Text>
                      {t}
                    </Text>
                  ))}
                </View>
              ))
            )}
          </View>
        );
      })}
    </View>
  );
}

function PrivacyNote() {
  return (
    <View style={styles.privacy}>
      <MaterialCommunityIcons name="shield-lock-outline" size={18} color={colors.deepOcean} />
      <Text style={styles.privacyText}>Sua SWOT é privada. Pontos a desenvolver e ameaças nunca aparecem em vagas, rankings ou certificados.</Text>
    </View>
  );
}

function Reward({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.reward}>
      <MaterialCommunityIcons name={icon as never} size={16} color={colors.goldDark} />
      <Text style={styles.rewardText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, marginTop: 16 },
  progressDot: { flex: 1, height: 6, borderRadius: 3 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  navRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  intro: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 20, gap: 12, alignItems: 'center', ...shadow.card },
  introIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: '#FCE7F3', alignItems: 'center', justifyContent: 'center' },
  introTitle: { fontFamily: fonts.heading, fontSize: 20, color: colors.deepOcean, textAlign: 'center' },
  introText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, textAlign: 'center', lineHeight: 21 },
  rewardRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  reward: { flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  rewardText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.goldDark },
  privacy: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#E0ECF8', padding: 12, borderRadius: radius.md, alignSelf: 'stretch' },
  privacyText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.deepOcean, lineHeight: 17 },
  qHead: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.lg },
  qLetter: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  question: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  privateTag: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  privateText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  addRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  addBtn: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestion: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  suggestionText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  item: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, gap: 6, ...shadow.card },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 14, color: colors.deepOcean },
  iconBtn: { padding: 4 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  prioLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginRight: 4 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8 },
  linkBtnText: { fontFamily: fonts.bodySemi, fontSize: 12 },
  linkInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 8, fontFamily: fonts.body, fontSize: 13, color: colors.deepOcean },
  linkText: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  count: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
  matrix: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48%', flexGrow: 1, borderRadius: radius.lg, padding: 12, gap: 4, minHeight: 120 },
  cellHead: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  cellTitle: { flexShrink: 1, fontFamily: fonts.headingBold, fontSize: 13 },
  cellItem: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, lineHeight: 17 },
  cellMore: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  versionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  versionText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted },
  reflection: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, ...shadow.card },
  reflectionLabel: { fontFamily: fonts.headingBold, fontSize: 12, color: colors.muted },
  reflectionText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, marginTop: 4, lineHeight: 20 },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 17, color: colors.deepOcean },
  historyCard: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, gap: 4, ...shadow.card },
  historyTitle: { fontFamily: fonts.headingBold, fontSize: 13, color: colors.deepOcean },
  historyQ: { fontFamily: fonts.bodySemi, fontSize: 12, marginTop: 4 },
  historyLine: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft },
});
