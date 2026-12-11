import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { maskDay, Sheet } from '@/components/Sheet';
import type { Agreement, Feedback, FeedbackInput, FeedbackKind, OneOnOne } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const RELATIONS = [
  { id: 'gestor', label: 'Gestor(a)' },
  { id: 'colega', label: 'Colega' },
  { id: 'cliente', label: 'Cliente' },
  { id: 'mentor', label: 'Mentor(a)' },
  { id: 'liderado', label: 'Liderado(a)' },
  { id: 'outro', label: 'Outro' },
];
const today = () => new Date().toISOString().slice(0, 10);
const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const parseDay = (v: string) => {
  const m = v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
};
const toDay = (iso: string) => iso.split('-').reverse().join('/');

/** Feedbacks, reconhecimentos e conversas 1:1 (F07). */
export default function Feedbacks() {
  const insets = useSafeAreaInsets();
  const { backend, addFeedback, saveOneOnOne, reload } = useGame();
  const [tab, setTab] = useState<'feedbacks' | 'umum'>('feedbacks');
  const [feedbacks, setFeedbacks] = useState<Feedback[] | null>(null);
  const [meetings, setMeetings] = useState<OneOnOne[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addingFb, setAddingFb] = useState(false);
  const [editing, setEditing] = useState<OneOnOne | null>(null);

  const load = useCallback(async () => {
    try {
      const [f, m] = await Promise.all([backend.listFeedbacks(), backend.listOneOnOnes()]);
      setFeedbacks(f);
      setMeetings(m);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setFeedbacks([]);
      setMeetings([]);
    }
  }, [backend]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const toggleAgreement = (m: OneOnOne, idx: number) =>
    act(() => saveOneOnOne({ ...m, agreements: m.agreements.map((a, i) => (i === idx ? { ...a, done: !a.done } : a)) }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Feedbacks e 1:1" subtitle="Guarde o que ouviu e transforme conversas em próximos passos." />
        <View style={styles.body}>
          <View style={styles.tabs}>
            <Chip icon="message-star-outline" label={`Feedbacks${feedbacks ? ` (${feedbacks.length})` : ''}`} selected={tab === 'feedbacks'} onPress={() => setTab('feedbacks')} />
            <Chip icon="account-voice" label={`Conversas 1:1${meetings ? ` (${meetings.length})` : ''}`} selected={tab === 'umum'} onPress={() => setTab('umum')} />
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          {!feedbacks && <ActivityIndicator color={colors.growth} />}

          {tab === 'feedbacks' && feedbacks && (
            <>
              <GameButton title="Registrar feedback" icon={<MaterialCommunityIcons name="plus" size={20} color={colors.white} />} onPress={() => setAddingFb(true)} />
              {feedbacks.length === 0 && (
                <Empty title="Nenhum feedback ainda" text="Elogios e pontos de melhoria se perdem em conversas e e-mails. Guarde aqui e defina o que vai fazer com cada um." />
              )}
              {feedbacks.map((f) => (
                <Animated.View key={f.id} entering={FadeIn.duration(220)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Badge
                      icon={f.kind === 'reconhecimento' ? 'hand-clap' : 'sprout'}
                      label={f.kind === 'reconhecimento' ? 'Reconhecimento' : 'Desenvolvimento'}
                      tone={f.kind === 'reconhecimento' ? 'good' : 'dev'}
                    />
                    <PressableScale onPress={() => act(() => backend.deleteFeedback(f.id))} accessibilityLabel="Remover feedback" style={{ padding: 2 }}>
                      <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.muted} />
                    </PressableScale>
                  </View>
                  <Text style={styles.content}>“{f.content}”</Text>
                  <Text style={styles.meta}>
                    {[f.fromName, RELATIONS.find((r) => r.id === f.relation)?.label, fmt(f.receivedOn)].filter(Boolean).join(' · ')} · relato próprio
                  </Text>
                  {f.action && (
                    <Text style={styles.action}>
                      <Text style={{ fontFamily: fonts.bodySemi }}>O que vou fazer: </Text>
                      {f.action}
                    </Text>
                  )}
                </Animated.View>
              ))}
            </>
          )}

          {tab === 'umum' && meetings && (
            <>
              <GameButton
                title="Preparar uma 1:1"
                icon={<MaterialCommunityIcons name="calendar-plus" size={20} color={colors.white} />}
                onPress={() => setEditing({ id: null, withName: '', date: today(), agenda: '', summary: '', agreements: [], status: 'planejada' })}
              />
              {meetings.length === 0 && (
                <Empty title="Sua próxima conversa de carreira" text="Prepare a pauta com suas conquistas, desafios e dúvidas. Depois, registre o resumo e os combinados." />
              )}
              {meetings.map((m) => (
                <Animated.View key={m.id} entering={FadeIn.duration(220)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Badge icon={m.status === 'realizada' ? 'check' : 'calendar-blank'} label={m.status === 'realizada' ? 'Realizada' : 'Planejada'} tone={m.status === 'realizada' ? 'good' : 'plan'} />
                    <Text style={styles.meta}>{fmt(m.date)}</Text>
                  </View>
                  <Text style={styles.title}>1:1 {m.withName ? `com ${m.withName}` : ''}</Text>
                  {m.status === 'planejada' && m.agenda && (
                    <Text style={styles.text} numberOfLines={4}>
                      {m.agenda}
                    </Text>
                  )}
                  {m.summary && <Text style={styles.text}>{m.summary}</Text>}
                  {m.agreements.map((a, i) => (
                    <PressableScale key={`${a.text}-${i}`} haptic onPress={() => toggleAgreement(m, i)} accessibilityLabel={a.text} style={styles.agreement}>
                      <MaterialCommunityIcons name={a.done ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20} color={a.done ? colors.growthDark : colors.muted} />
                      <Text style={[styles.text, { flex: 1 }, a.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{a.text}</Text>
                    </PressableScale>
                  ))}
                  <View style={styles.actions}>
                    <Small
                      icon={m.status === 'planejada' ? 'clipboard-check-outline' : 'pencil-outline'}
                      label={m.status === 'planejada' ? 'Registrar conversa' : 'Editar'}
                      onPress={() => setEditing({ ...m, status: 'realizada' })}
                    />
                    <Small icon="trash-can-outline" label="Remover" onPress={() => act(() => backend.deleteOneOnOne(m.id!))} />
                  </View>
                </Animated.View>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      {addingFb && (
        <AddFeedback
          onClose={() => setAddingFb(false)}
          onSave={async (i) => {
            await addFeedback(i);
            setAddingFb(false);
            await load();
          }}
        />
      )}
      {editing && (
        <EditMeeting
          meeting={editing}
          onClose={() => setEditing(null)}
          onSave={async (m) => {
            await saveOneOnOne(m);
            setEditing(null);
            await load();
          }}
        />
      )}
    </View>
  );
}

function AddFeedback({ onClose, onSave }: { onClose: () => void; onSave: (i: FeedbackInput) => Promise<void> }) {
  const [kind, setKind] = useState<FeedbackKind>('reconhecimento');
  const [content, setContent] = useState('');
  const [from, setFrom] = useState('');
  const [relation, setRelation] = useState<string | null>(null);
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Sheet title="Registrar feedback" onClose={onClose}>
      <View style={styles.tabs}>
        <Chip icon="hand-clap" label="Reconhecimento" selected={kind === 'reconhecimento'} onPress={() => setKind('reconhecimento')} />
        <Chip icon="sprout" label="Desenvolvimento" selected={kind === 'desenvolvimento'} onPress={() => setKind('desenvolvimento')} />
      </View>
      <Field label="O que foi dito" placeholder="Escreva com as palavras que você lembra" value={content} onChangeText={setContent} multiline maxLength={2000} />
      <Field label="Quem deu (opcional)" placeholder="Nome ou iniciais" value={from} onChangeText={setFrom} maxLength={80} />
      <View style={styles.tabs}>
        {RELATIONS.map((r) => (
          <Chip key={r.id} label={r.label} selected={relation === r.id} onPress={() => setRelation(relation === r.id ? null : r.id)} />
        ))}
      </View>
      <Field
        label={kind === 'reconhecimento' ? 'Como vai usar isso (opcional)' : 'O que vai fazer a respeito (opcional)'}
        placeholder="Ex.: incluir no portfólio / praticar em reuniões"
        value={action}
        onChangeText={setAction}
        maxLength={500}
      />
      <Text style={styles.hint}>Fica registrado como relato seu. Só você vê.</Text>
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton
        title="Salvar · +20 XP"
        loading={busy}
        disabled={content.trim().length < 5}
        onPress={async () => {
          setBusy(true);
          setErr(null);
          try {
            await onSave({ kind, content: content.trim(), fromName: from.trim() || null, relation, action: action.trim() || null, receivedOn: today() });
          } catch (e) {
            setErr(e instanceof Error ? e.message : String(e));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Sheet>
  );
}

function EditMeeting({ meeting, onClose, onSave }: { meeting: OneOnOne; onClose: () => void; onSave: (m: OneOnOne) => Promise<void> }) {
  const { backend } = useGame();
  const [withName, setWithName] = useState(meeting.withName ?? '');
  const [day, setDay] = useState(toDay(meeting.date));
  const [agenda, setAgenda] = useState(meeting.agenda ?? '');
  const [summary, setSummary] = useState(meeting.summary ?? '');
  const [agreements, setAgreements] = useState<Agreement[]>(meeting.agreements);
  const [newAg, setNewAg] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const realized = meeting.status === 'realizada';

  // Pauta sugerida a partir do que já está no app: conquistas e desafios recentes e metas abertas.
  const suggest = async () => {
    try {
      const [journal, metas] = await Promise.all([backend.listJournal(), backend.listMilestones()]);
      const wins = journal.filter((j) => j.kind === 'conquista').slice(0, 3);
      const challenges = journal.filter((j) => j.kind === 'desafio').slice(0, 2);
      const open = metas.filter((m) => m.status === 'ativa').slice(0, 3);
      const lines = [
        wins.length ? `Conquistas recentes:\n${wins.map((w) => `• ${w.body.slice(0, 90)}`).join('\n')}` : '',
        challenges.length ? `Desafios:\n${challenges.map((c) => `• ${c.body.slice(0, 90)}`).join('\n')}` : '',
        open.length ? `Metas em andamento:\n${open.map((m) => `• ${m.title}`).join('\n')}` : '',
        'Dúvidas e pedidos de apoio:\n• ',
      ].filter(Boolean);
      setAgenda(lines.join('\n\n'));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const addAg = () => {
    const t = newAg.trim();
    if (!t) return;
    setAgreements((a) => [...a, { text: t.slice(0, 200), done: false }]);
    setNewAg('');
  };

  return (
    <Sheet title={realized ? 'Registrar a conversa' : 'Preparar 1:1'} onClose={onClose}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1.4 }}>
          <Field label="Com quem" placeholder="Ex.: Ana (gestora)" value={withName} onChangeText={setWithName} maxLength={80} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Data" placeholder="DD/MM/AAAA" value={day} onChangeText={(v) => setDay(maskDay(v))} keyboardType="number-pad" maxLength={10} />
        </View>
      </View>
      {!realized && (
        <>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Pauta</Text>
            <PressableScale haptic onPress={suggest} accessibilityLabel="Sugerir pauta" style={styles.suggest}>
              <MaterialCommunityIcons name="auto-fix" size={14} color={colors.purple} />
              <Text style={styles.suggestText}>Sugerir pauta</Text>
            </PressableScale>
          </View>
          <Field placeholder="O que quer falar? Conquistas, desafios, dúvidas, objetivos" value={agenda} onChangeText={setAgenda} multiline maxLength={3000} />
        </>
      )}
      {realized && (
        <>
          <Field label="Resumo da conversa" placeholder="O que foi conversado" value={summary} onChangeText={setSummary} multiline maxLength={3000} />
          <Text style={styles.label}>Combinados e próximos passos</Text>
          {agreements.map((a, i) => (
            <View key={`${a.text}-${i}`} style={styles.agreement}>
              <MaterialCommunityIcons name="arrow-right-bold-circle-outline" size={18} color={colors.growthDark} />
              <Text style={[styles.text, { flex: 1 }]}>{a.text}</Text>
              <PressableScale onPress={() => setAgreements((x) => x.filter((_, j) => j !== i))} accessibilityLabel="Remover combinado">
                <MaterialCommunityIcons name="close" size={18} color={colors.muted} />
              </PressableScale>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput style={styles.input} placeholder="Novo combinado" placeholderTextColor={colors.muted} value={newAg} onChangeText={setNewAg} onSubmitEditing={addAg} maxLength={200} />
            <PressableScale haptic onPress={addAg} accessibilityLabel="Adicionar combinado" style={styles.addBtn}>
              <MaterialCommunityIcons name="plus" size={22} color={colors.white} />
            </PressableScale>
          </View>
        </>
      )}
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton
        title={realized ? (agreements.length ? 'Salvar conversa · +20 XP' : 'Salvar conversa') : 'Salvar pauta'}
        loading={busy}
        onPress={async () => {
          const date = parseDay(day);
          if (!date) return setErr('Use a data no formato DD/MM/AAAA.');
          setBusy(true);
          setErr(null);
          try {
            await onSave({ ...meeting, withName: withName.trim() || null, date, agenda: agenda.trim() || null, summary: summary.trim() || null, agreements });
          } catch (e) {
            setErr(e instanceof Error ? e.message : String(e));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Sheet>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function Small({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.small}>
      <MaterialCommunityIcons name={icon as never} size={16} color={colors.deepOcean} />
      <Text style={styles.smallText}>{label}</Text>
    </PressableScale>
  );
}

const BADGE = {
  good: { bg: '#DCFCE7', color: colors.growthDark },
  dev: { bg: '#FEF3C7', color: colors.goldDark },
  plan: { bg: '#E0ECF8', color: colors.deepOcean },
};
function Badge({ icon, label, tone }: { icon: string; label: string; tone: keyof typeof BADGE }) {
  const t = BADGE[tone];
  return (
    <View style={[styles.badgeRow, { backgroundColor: t.bg }]}>
      <MaterialCommunityIcons name={icon as never} size={13} color={t.color} />
      <Text style={[styles.badgeText, { color: t.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  badgeText: { fontFamily: fonts.bodySemi, fontSize: 11 },
  body: { padding: 20, gap: 12 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  empty: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 6, ...shadow.card },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { fontFamily: fonts.bodySemi, fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  badgeGood: { backgroundColor: '#DCFCE7', color: colors.growthDark },
  badgeDev: { backgroundColor: '#FEF3C7', color: colors.goldDark },
  badgePlan: { backgroundColor: '#E0ECF8', color: colors.deepOcean },
  content: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.deepOcean, lineHeight: 20 },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  action: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, backgroundColor: colors.soft, padding: 8, borderRadius: radius.sm },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  agreement: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' },
  small: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.soft },
  smallText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  label: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: '#F3E8FF' },
  suggestText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.purple },
  input: { flex: 1, height: 48, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 14, color: colors.deepOcean, backgroundColor: colors.white },
  addBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.growthDark, alignItems: 'center', justifyContent: 'center' },
});
