import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { Milestone } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const DUE = [
  { label: '1 mês', months: 1 },
  { label: '3 meses', months: 3 },
  { label: '6 meses', months: 6 },
  { label: 'Sem prazo', months: 0 },
];
const addMonths = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + m);
  return d.toISOString().slice(0, 10);
};
const fmt = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

/** Plano de evolução (F08): metas com critério de sucesso, prazo e competência; concluir pede a evidência. */
export default function Metas() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard, addMilestone, completeMilestone, reload } = useGame();
  const [list, setList] = useState<Milestone[] | null>(null);
  const [ideas, setIdeas] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [completing, setCompleting] = useState<Milestone | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, swot] = await Promise.all([backend.listMilestones(), backend.listSwot().catch(() => [])]);
      setList(m);
      // Ideias de metas a partir dos pontos a desenvolver da SWOT (mais prioritários primeiro).
      setIdeas(
        [...(swot[0]?.weaknesses ?? [])]
          .sort((a, b) => b.priority - a.priority)
          .map((w) => w.text)
          .filter((t) => !m.some((x) => x.skill?.toLowerCase() === t.toLowerCase()))
          .slice(0, 4),
      );
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setList([]);
    }
  }, [backend]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const status = async (m: Milestone, s: 'ativa' | 'pausada' | 'remover') => {
    try {
      await backend.setMilestoneStatus(m.id, s);
      await Promise.all([load(), reload()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const open = (list ?? []).filter((m) => m.status !== 'concluida');
  const done = (list ?? []).filter((m) => m.status === 'concluida');
  const goal = dashboard?.goal;

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Plano de evolução" subtitle="Metas com critério de sucesso: cada uma concluída vale +100 XP." />
        <View style={styles.body}>
          <PressableScale onPress={() => router.push('/objetivo')} style={styles.goal} accessibilityLabel="Objetivo de carreira">
            <MaterialCommunityIcons name="flag-variant" size={22} color={colors.goldDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.goalLabel}>SEU NORTE</Text>
              <Text style={styles.goalTitle}>{goal ? goal.title : 'Defina seu objetivo de carreira'}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
          </PressableScale>

          <GameButton title="Nova meta" icon={<MaterialCommunityIcons name="plus" size={20} color={colors.white} />} onPress={() => setCreating(true)} />
          {error && <Text style={styles.error}>{error}</Text>}
          {!list && <ActivityIndicator color={colors.growth} />}

          {list && open.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Comece pelo primeiro passo</Text>
              <Text style={styles.emptyText}>
                Uma boa meta é pequena, tem prazo e um critério claro de sucesso. Ex.: “Apresentar o resultado do projeto X para a diretoria até março”.
              </Text>
            </View>
          )}

          {open.map((m) => (
            <Animated.View key={m.id} entering={FadeIn.duration(220)} style={[styles.card, m.status === 'pausada' && { opacity: 0.6 }]}>
              <View style={styles.row}>
                <Text style={styles.title}>{m.title}</Text>
                {m.status === 'pausada' && <Text style={styles.paused}>Pausada</Text>}
              </View>
              <Text style={styles.criterion}>
                <Text style={styles.criterionLabel}>Sucesso quando: </Text>
                {m.criterion}
              </Text>
              <View style={styles.tags}>
                {m.skill && <Tag icon="lightning-bolt" text={m.skill} />}
                {m.dueDate && <Tag icon="calendar" text={`até ${fmt(m.dueDate)}`} />}
              </View>
              <View style={styles.actions}>
                {m.status === 'ativa' ? (
                  <>
                    <PressableScale haptic onPress={() => setCompleting(m)} style={styles.doneBtn} accessibilityLabel={`Concluir ${m.title}`}>
                      <MaterialCommunityIcons name="check-bold" size={16} color={colors.white} />
                      <Text style={styles.doneText}>Concluir · +100 XP</Text>
                    </PressableScale>
                    <Small icon="pause" label="Pausar" onPress={() => status(m, 'pausada')} />
                  </>
                ) : (
                  <Small icon="play" label="Retomar" onPress={() => status(m, 'ativa')} />
                )}
                <Small icon="trash-can-outline" label="Remover" onPress={() => status(m, 'remover')} />
              </View>
            </Animated.View>
          ))}

          {done.length > 0 && <Text style={styles.section}>Concluídas ({done.length})</Text>}
          {done.map((m) => (
            <View key={m.id} style={[styles.card, styles.cardDone]}>
              <View style={styles.row}>
                <MaterialCommunityIcons name="check-decagram" size={20} color={colors.growthDark} />
                <Text style={[styles.title, { flex: 1 }]}>{m.title}</Text>
              </View>
              {m.evidence && <Text style={styles.evidence}>“{m.evidence}”</Text>}
              {m.completedAt && <Text style={styles.date}>Concluída em {fmt(m.completedAt)}</Text>}
            </View>
          ))}
        </View>
      </ScrollView>

      {creating && (
        <NewMilestone
          ideas={ideas}
          onClose={() => setCreating(false)}
          onSave={async (i) => {
            await addMilestone(i);
            setCreating(false);
            await load();
          }}
        />
      )}
      {completing && (
        <CompleteMilestone
          milestone={completing}
          onClose={() => setCompleting(null)}
          onSave={async (evidence) => {
            await completeMilestone(completing.id, evidence);
            setCompleting(null);
            await load();
          }}
        />
      )}
    </View>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.row}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Fechar" style={styles.closeX}>
              <MaterialCommunityIcons name="close" size={22} color={colors.deepOcean} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function NewMilestone({ ideas, onClose, onSave }: { ideas: string[]; onClose: () => void; onSave: (i: { title: string; criterion: string; skill?: string; dueDate: string | null }) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [criterion, setCriterion] = useState('');
  const [skill, setSkill] = useState('');
  const [due, setDue] = useState(3);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Sheet title="Nova meta" onClose={onClose}>
      {ideas.length > 0 && (
        <>
          <Text style={styles.hint}>Ideias da sua SWOT (pontos a desenvolver):</Text>
          <View style={styles.tags}>
            {ideas.map((i) => (
              <Chip
                key={i}
                label={i}
                selected={skill === i}
                onPress={() => {
                  setSkill(i);
                  if (!title) setTitle(`Desenvolver ${i.toLowerCase()}`);
                }}
              />
            ))}
          </View>
        </>
      )}
      <Field label="O que você quer alcançar?" placeholder="Ex.: Liderar a apresentação do projeto" value={title} onChangeText={setTitle} maxLength={120} />
      <Field label="Como vai saber que conseguiu?" placeholder="Ex.: Apresentei para a diretoria e recebi o ok" value={criterion} onChangeText={setCriterion} maxLength={300} multiline />
      <Field label="Competência que desenvolve (opcional)" placeholder="Ex.: Comunicação" value={skill} onChangeText={setSkill} maxLength={60} />
      <Text style={styles.hint}>Prazo</Text>
      <View style={styles.tags}>
        {DUE.map((d) => (
          <Chip key={d.label} label={d.label} selected={due === d.months} onPress={() => setDue(d.months)} />
        ))}
      </View>
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton
        title="Criar meta"
        loading={busy}
        disabled={title.trim().length < 3 || criterion.trim().length < 5}
        onPress={async () => {
          setBusy(true);
          setErr(null);
          try {
            await onSave({ title: title.trim(), criterion: criterion.trim(), skill: skill.trim() || undefined, dueDate: due ? addMonths(due) : null });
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

function CompleteMilestone({ milestone, onClose, onSave }: { milestone: Milestone; onClose: () => void; onSave: (evidence: string) => Promise<void> }) {
  const [evidence, setEvidence] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Sheet title="Concluir meta" onClose={onClose}>
      <Text style={styles.title}>{milestone.title}</Text>
      <Text style={styles.criterion}>
        <Text style={styles.criterionLabel}>Critério: </Text>
        {milestone.criterion}
      </Text>
      <Field label="Como você atingiu o critério?" placeholder="Conte em uma frase o que aconteceu" value={evidence} onChangeText={setEvidence} maxLength={500} multiline autoFocus />
      <Text style={styles.hint}>Isso vira evidência no seu histórico. O resultado é autodeclarado.</Text>
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton
        title="Concluir · +100 XP"
        loading={busy}
        disabled={evidence.trim().length < 10}
        onPress={async () => {
          setBusy(true);
          setErr(null);
          try {
            await onSave(evidence.trim());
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

function Tag({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.tag}>
      <MaterialCommunityIcons name={icon as never} size={12} color={colors.deepOcean} />
      <Text style={styles.tagText}>{text}</Text>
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

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFBEB', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: '#FDE68A' },
  goalLabel: { fontFamily: fonts.headingBold, fontSize: 10, letterSpacing: 1.5, color: colors.goldDark },
  goalTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  empty: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 8, ...shadow.card },
  cardDone: { backgroundColor: '#F0FDF4' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  paused: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, backgroundColor: colors.soft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  criterion: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  criterionLabel: { fontFamily: fonts.bodySemi, color: colors.deepOcean },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 },
  doneBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.growthDark, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  doneText: { fontFamily: fonts.headingBold, fontSize: 12, color: colors.white },
  small: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.soft },
  smallText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  section: { fontFamily: fonts.heading, fontSize: 16, color: colors.deepOcean, marginTop: 8 },
  evidence: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, fontStyle: 'italic' },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.soft, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: '90%' },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 20, color: colors.deepOcean },
  closeX: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
