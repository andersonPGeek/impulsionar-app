import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { Checkin, LifeTreeVersion } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

/** Os 12 pilares da Árvore da Vida (spec F04). */
const PILLARS = [
  { id: 'criatividade', label: 'Criatividade e diversão', short: 'Diversão', icon: 'palette' },
  { id: 'plenitude', label: 'Plenitude e felicidade', short: 'Felicidade', icon: 'emoticon-happy-outline' },
  { id: 'espiritualidade', label: 'Espiritualidade', short: 'Espiritual.', icon: 'meditation' },
  { id: 'saude', label: 'Saúde e disposição', short: 'Saúde', icon: 'heart-pulse' },
  { id: 'intelectual', label: 'Desenvolvimento intelectual', short: 'Intelecto', icon: 'book-open-page-variant' },
  { id: 'emocional', label: 'Equilíbrio emocional', short: 'Emocional', icon: 'scale-balance' },
  { id: 'familia', label: 'Família', short: 'Família', icon: 'home-heart' },
  { id: 'amoroso', label: 'Desenvolvimento amoroso', short: 'Amor', icon: 'heart-outline' },
  { id: 'social', label: 'Vida social', short: 'Social', icon: 'account-group-outline' },
  { id: 'proposito', label: 'Realização e propósito', short: 'Propósito', icon: 'flag-outline' },
  { id: 'financeiro', label: 'Recursos financeiros', short: 'Finanças', icon: 'cash' },
  { id: 'contribuicao', label: 'Contribuição social', short: 'Contribuição', icon: 'hand-heart-outline' },
];
const MOODS = ['emoticon-sad-outline', 'emoticon-confused-outline', 'emoticon-neutral-outline', 'emoticon-happy-outline', 'emoticon-excited-outline'];
const MOOD_COLOR = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#16A34A'];
const MOOD_LABEL = ['Muito mal', 'Mal', 'Mais ou menos', 'Bem', 'Muito bem'];
const fmt = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

/** Árvore da Vida e check-in de bem-estar (F04). Privado: nada aqui gera XP, vai para vagas ou certificados. */
export default function Arvore() {
  const insets = useSafeAreaInsets();
  const { backend } = useGame();
  const [versions, setVersions] = useState<LifeTreeVersion[] | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [scores, setScores] = useState<Record<string, number> | null>(null);
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const [v, c] = await Promise.all([backend.listLifeTree(), backend.listCheckins()]);
      setVersions(v);
      setCheckins(c);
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

  const latest = versions?.[0];
  const previous = versions?.[1];
  const editing = scores !== null;

  const startEdit = () => setScores(Object.fromEntries(PILLARS.map((p) => [p.id, latest?.scores[p.id] ?? 5])));

  const saveTree = async () => {
    if (!scores) return;
    setBusy(true);
    try {
      await backend.saveLifeTree(scores, note);
      setScores(null);
      setNote('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const saveCheckin = async () => {
    if (!mood) return;
    setBusy(true);
    try {
      await backend.addCheckin(mood, reason);
      setMsg(
        mood <= 2
          ? 'Obrigado por compartilhar. Dias difíceis acontecem. Se quiser conversar com alguém agora, o CVV atende 24 horas pelo telefone 188 ou pelo chat, de graça e com sigilo.'
          : 'Check-in registrado. Cuidar de você também faz parte da carreira.',
      );
      setMood(null);
      setReason('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const deleteAll = async () => {
    setBusy(true);
    try {
      await backend.deleteWellbeing('arvore');
      await backend.deleteWellbeing('checkin');
      setConfirmDelete(false);
      setMsg('Todos os registros de bem-estar foram apagados.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Árvore da Vida" subtitle="Seu equilíbrio em 12 pilares. Opcional e só seu." />
        <View style={styles.body}>
          <View style={styles.privacy}>
            <MaterialCommunityIcons name="shield-lock-outline" size={18} color={colors.deepOcean} />
            <Text style={styles.privacyText}>Privado: não vale XP, não aparece em vagas, rankings nem certificados. Não é diagnóstico. Você pode apagar tudo quando quiser.</Text>
          </View>

          {/* Check-in de bem-estar */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Como você está hoje?</Text>
            <View style={styles.moods}>
              {MOODS.map((m, i) => (
                <PressableScale key={m} haptic onPress={() => setMood(i + 1)} accessibilityLabel={MOOD_LABEL[i]} style={[styles.mood, mood === i + 1 && styles.moodOn]}>
                  <MaterialCommunityIcons name={m as never} size={30} color={mood === i + 1 ? MOOD_COLOR[i] : colors.muted} />
                </PressableScale>
              ))}
            </View>
            {mood && (
              <>
                <Field placeholder="Quer contar o motivo? (opcional)" value={reason} onChangeText={setReason} maxLength={500} />
                <GameButton title="Registrar check-in" variant="primary" loading={busy} onPress={saveCheckin} />
              </>
            )}
            {msg && <Text style={styles.msg}>{msg}</Text>}
            {msg?.includes('CVV') && (
              <PressableScale onPress={() => WebBrowser.openBrowserAsync('https://cvv.org.br')} accessibilityLabel="Abrir site do CVV" style={styles.link}>
                <Text style={styles.linkText}>Abrir cvv.org.br</Text>
              </PressableScale>
            )}
            {checkins.length > 0 && (
              <View style={styles.history}>
                {checkins.slice(0, 7).reverse().map((c) => (
                  <View key={c.id} style={{ alignItems: 'center' }}>
                    <MaterialCommunityIcons name={MOODS[c.mood - 1] as never} size={20} color={MOOD_COLOR[c.mood - 1]} />
                    <Text style={styles.small}>{fmt(c.createdAt)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Árvore */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sua roda dos 12 pilares</Text>
            {!versions ? (
              <ActivityIndicator color={colors.growth} />
            ) : editing ? (
              <>
                <Text style={styles.hint}>De 0 (precisa de atenção) a 10 (plenamente satisfeito).</Text>
                {PILLARS.map((p) => (
                  <View key={p.id} style={{ gap: 6 }}>
                    <View style={styles.pillarHead}>
                      <MaterialCommunityIcons name={p.icon as never} size={16} color={colors.deepOcean} />
                      <Text style={styles.pillarLabel}>{p.label}</Text>
                      <Text style={styles.pillarScore}>{scores![p.id]}</Text>
                    </View>
                    <View style={styles.scale}>
                      {Array.from({ length: 11 }).map((_, n) => (
                        <Pressable
                          key={n}
                          onPress={() => setScores((s) => ({ ...s!, [p.id]: n }))}
                          accessibilityRole="button"
                          accessibilityLabel={`${p.label}: ${n}`}
                          hitSlop={{ top: 6, bottom: 6 }}
                          style={({ pressed }) => [styles.step, n <= scores![p.id] && { backgroundColor: colorFor(scores![p.id]) }, pressed && { opacity: 0.7 }]}
                        />
                      ))}
                    </View>
                  </View>
                ))}
                <Field placeholder="Uma reflexão sobre este momento (opcional)" value={note} onChangeText={setNote} multiline maxLength={1000} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <GameButton title="Cancelar" variant="ghost" onPress={() => setScores(null)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <GameButton title="Salvar" loading={busy} onPress={saveTree} />
                  </View>
                </View>
              </>
            ) : latest ? (
              <>
                <Wheel scores={latest.scores} />
                <Text style={styles.hint}>Avaliado em {fmt(latest.createdAt)}</Text>
                {previous && <Changes now={latest.scores} before={previous.scores} />}
                {latest.note && <Text style={styles.note}>“{latest.note}”</Text>}
                <GameButton title="Atualizar minha árvore" variant="primary" onPress={startEdit} />
              </>
            ) : (
              <>
                <Text style={styles.hint}>Avalie como está cada área da sua vida. Ajuda a planejar a carreira respeitando seu ritmo e suas prioridades.</Text>
                <GameButton title="Fazer minha primeira avaliação" variant="primary" onPress={startEdit} />
              </>
            )}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}
          {(versions?.length || checkins.length) && !editing ? (
            confirmDelete ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Apagar todos os registros?</Text>
                <Text style={styles.hint}>A Árvore da Vida e os check-ins serão apagados de vez. Não dá para desfazer.</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <GameButton title="Cancelar" variant="ghost" onPress={() => setConfirmDelete(false)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <GameButton title="Apagar" variant="gold" loading={busy} onPress={deleteAll} />
                  </View>
                </View>
              </View>
            ) : (
              <PressableScale onPress={() => setConfirmDelete(true)} accessibilityLabel="Apagar registros de bem-estar" style={styles.delete}>
                <MaterialCommunityIcons name="delete-outline" size={18} color={colors.muted} />
                <Text style={styles.deleteText}>Apagar meus registros de bem-estar</Text>
              </PressableScale>
            )
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const colorFor = (v: number) => (v >= 8 ? colors.growth : v >= 5 ? colors.gold : '#F97316');

/** Roda da vida: 12 fatias, o raio de cada uma mostra a nota. */
function Wheel({ scores }: { scores: Record<string, number> }) {
  const size = 280;
  const c = size / 2;
  const R = 105;
  const slice = (Math.PI * 2) / PILLARS.length;
  const arc = (i: number, r: number) => {
    const a0 = -Math.PI / 2 + i * slice + 0.02;
    const a1 = a0 + slice - 0.04;
    const p = (a: number, rr: number) => `${c + rr * Math.cos(a)} ${c + rr * Math.sin(a)}`;
    return `M ${c} ${c} L ${p(a0, r)} A ${r} ${r} 0 0 1 ${p(a1, r)} Z`;
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        <G>
          {[2.5, 5, 7.5, 10].map((g) => (
            <Circle key={g} cx={c} cy={c} r={(R * g) / 10} stroke={colors.border} strokeWidth={1} fill="none" />
          ))}
          {PILLARS.map((p, i) => (
            <Path key={p.id} d={arc(i, Math.max(4, (R * (scores[p.id] ?? 0)) / 10))} fill={colorFor(scores[p.id] ?? 0)} opacity={0.85} />
          ))}
          {PILLARS.map((p, i) => {
            const a = -Math.PI / 2 + (i + 0.5) * slice;
            return (
              <SvgText key={p.id} x={c + (R + 20) * Math.cos(a)} y={c + (R + 20) * Math.sin(a) + 3} fontSize={9} fill={colors.muted} textAnchor="middle">
                {p.short}
              </SvgText>
            );
          })}
        </G>
      </Svg>
    </View>
  );
}

function Changes({ now, before }: { now: Record<string, number>; before: Record<string, number> }) {
  const diffs = PILLARS.map((p) => ({ p, d: (now[p.id] ?? 0) - (before[p.id] ?? 0) }))
    .filter((x) => x.d !== 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
    .slice(0, 4);
  if (!diffs.length) return <Text style={styles.hint}>Sem mudanças desde a avaliação anterior.</Text>;
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.pillarLabel}>Desde a última avaliação</Text>
      {diffs.map(({ p, d }) => (
        <Text key={p.id} style={styles.hint}>
          <Text style={{ color: d > 0 ? colors.growthDark : '#F97316', fontFamily: fonts.bodySemi }}>{d > 0 ? `▲ +${d}` : `▼ ${d}`}</Text> {p.label}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  privacy: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#E0ECF8', padding: 12, borderRadius: radius.md },
  privacyText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.deepOcean, lineHeight: 17 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 12, ...shadow.card },
  cardTitle: { fontFamily: fonts.heading, fontSize: 16, color: colors.deepOcean },
  moods: { flexDirection: 'row', justifyContent: 'space-between' },
  mood: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  moodOn: { backgroundColor: '#DCFCE7', borderWidth: 2, borderColor: colors.growth },
  msg: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.deepOcean, lineHeight: 19 },
  link: { alignSelf: 'flex-start', paddingVertical: 4 },
  linkText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.purple, textDecorationLine: 'underline' },
  history: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  small: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, fontStyle: 'italic' },
  pillarHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillarLabel: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean },
  pillarScore: { fontFamily: fonts.heading, fontSize: 15, color: colors.deepOcean, width: 24, textAlign: 'right' },
  scale: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 22, borderRadius: 6, backgroundColor: colors.border },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  delete: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', padding: 12 },
  deleteText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
});
