import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { maskMonth, parseMonth, Sheet } from '@/components/Sheet';
import type { Education, EducationLevel, EmploymentType, Experience } from '@/lib/backend';
import { EMPLOYMENT, LEVELS } from '@/lib/labels';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

const STATUS = [
  { id: 'concluido', label: 'Concluído' },
  { id: 'cursando', label: 'Cursando' },
  { id: 'trancado', label: 'Trancado' },
] as const;

const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
const toMonth = (iso: string | null) => (iso ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
const splitList = (v: string) =>
  v
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Duração legível entre duas datas (fim nulo = até hoje). */
function duration(start: string, end: string | null) {
  const a = new Date(`${start}T12:00:00`);
  const b = end ? new Date(`${end}T12:00:00`) : new Date();
  const months = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} ano${y > 1 ? 's' : ''}` : '', m ? `${m} ${m > 1 ? 'meses' : 'mês'}` : ''].filter(Boolean).join(' e ');
}

/** Trajetória profissional e formação acadêmica: alimentam o currículo e as competências. */
export default function Trajetoria() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ aba?: string }>();
  const { backend, saveExperience, saveEducation, reload } = useGame();
  const [tab, setTab] = useState<'experiencias' | 'formacao'>(params.aba === 'formacao' ? 'formacao' : 'experiencias');
  const [exps, setExps] = useState<Experience[] | null>(null);
  const [edus, setEdus] = useState<Education[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editExp, setEditExp] = useState<Experience | null>(null);
  const [editEdu, setEditEdu] = useState<Education | null>(null);

  const load = useCallback(async () => {
    try {
      const [e, f] = await Promise.all([backend.listExperiences(), backend.listEducation()]);
      setExps(e);
      setEdus(f);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setExps([]);
      setEdus([]);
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

  const expXp = (exps?.length ?? 0) < 5;
  const eduXp = (edus?.length ?? 0) < 3;

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader title="Trajetória" subtitle="Seus cargos, empresas e formação. Tudo isso vai para o currículo e para as suas competências." />
        <View style={styles.body}>
          <View style={styles.tabs}>
            <Chip icon="briefcase-variant" label={`Experiências${exps ? ` (${exps.length})` : ''}`} selected={tab === 'experiencias'} onPress={() => setTab('experiencias')} />
            <Chip icon="school" label={`Formação acadêmica${edus ? ` (${edus.length})` : ''}`} selected={tab === 'formacao'} onPress={() => setTab('formacao')} />
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          {!exps && <ActivityIndicator color={colors.growth} />}

          {tab === 'experiencias' && exps && (
            <>
              <GameButton
                title={expXp ? 'Adicionar experiência · +25 XP' : 'Adicionar experiência'}
                icon={<MaterialCommunityIcons name="plus" size={20} color={colors.white} />}
                onPress={() => setEditExp({ id: null, company: '', roleTitle: '', employmentType: null, location: null, startDate: '', endDate: null, description: null, achievements: [], skills: [] })}
              />
              {exps.length === 0 && (
                <Empty icon="briefcase-variant-outline" title="Conte sua trajetória" text="Comece pelo cargo atual ou pelo mais recente. Empresa, período e o que você fez ajudam a IA a entender suas competências." />
              )}
              {exps.map((e, idx) => (
                <Animated.View key={e.id} entering={FadeIn.duration(220)} style={styles.row}>
                  <View style={styles.rail}>
                    <View style={[styles.dot, !e.endDate && styles.dotNow]}>
                      <MaterialCommunityIcons name="briefcase-variant" size={15} color={colors.white} />
                    </View>
                    {idx < exps.length - 1 && <View style={styles.line} />}
                  </View>
                  <View style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.title, { flex: 1 }]}>{e.roleTitle}</Text>
                      {!e.endDate && <Text style={styles.now}>Atual</Text>}
                    </View>
                    <Text style={styles.org}>
                      {e.company}
                      {e.employmentType ? ` · ${EMPLOYMENT.find((t) => t.id === e.employmentType)?.label}` : ''}
                      {e.location ? ` · ${e.location}` : ''}
                    </Text>
                    <Text style={styles.meta}>
                      {monthYear(e.startDate)} – {e.endDate ? monthYear(e.endDate) : 'atual'} · {duration(e.startDate, e.endDate)}
                    </Text>
                    {e.description && <Text style={styles.text}>{e.description}</Text>}
                    {e.achievements.map((a) => (
                      <View key={a} style={styles.achievement}>
                        <MaterialCommunityIcons name="check-circle" size={15} color={colors.growthDark} />
                        <Text style={[styles.text, { flex: 1 }]}>{a}</Text>
                      </View>
                    ))}
                    <Skills list={e.skills} />
                    <View style={styles.actions}>
                      <Small icon="pencil-outline" label="Editar" onPress={() => setEditExp(e)} />
                      <Small icon="trash-can-outline" label="Remover" onPress={() => act(() => backend.deleteExperience(e.id!))} />
                    </View>
                  </View>
                </Animated.View>
              ))}
            </>
          )}

          {tab === 'formacao' && edus && (
            <>
              <GameButton
                title={eduXp ? 'Adicionar formação · +25 XP' : 'Adicionar formação'}
                icon={<MaterialCommunityIcons name="plus" size={20} color={colors.white} />}
                onPress={() => setEditEdu({ id: null, institution: '', course: '', level: 'graduacao', status: 'concluido', startDate: null, endDate: null, description: null, skills: [] })}
              />
              {edus.length === 0 && (
                <Empty icon="school-outline" title="Sua formação acadêmica" text="Graduação, pós, MBA, cursos técnicos e certificações. Concluir uma formação também desbloqueia a medalha Aprendizado em movimento." />
              )}
              {edus.map((f) => (
                <Animated.View key={f.id} entering={FadeIn.duration(220)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.levelTag}>{LEVELS.find((l) => l.id === f.level)?.label.toUpperCase()}</Text>
                    <Text style={[styles.statusTag, f.status === 'concluido' ? styles.statusDone : styles.statusOn]}>{STATUS.find((s) => s.id === f.status)?.label}</Text>
                  </View>
                  <Text style={styles.title}>{f.course}</Text>
                  <Text style={styles.org}>{f.institution}</Text>
                  {(f.startDate || f.endDate) && (
                    <Text style={styles.meta}>
                      {[f.startDate && monthYear(f.startDate), f.endDate ? monthYear(f.endDate) : f.status === 'cursando' ? 'atual' : null].filter(Boolean).join(' – ')}
                    </Text>
                  )}
                  {f.description && <Text style={styles.text}>{f.description}</Text>}
                  <Skills list={f.skills} />
                  <View style={styles.actions}>
                    <Small icon="pencil-outline" label="Editar" onPress={() => setEditEdu(f)} />
                    <Small icon="trash-can-outline" label="Remover" onPress={() => act(() => backend.deleteEducation(f.id!))} />
                  </View>
                </Animated.View>
              ))}
            </>
          )}
          <Text style={styles.hint}>Informações autodeclaradas. Ganham XP as 5 primeiras experiências e as 3 primeiras formações.</Text>
        </View>
      </ScrollView>
      {editExp && (
        <ExperienceSheet
          initial={editExp}
          xp={!editExp.id && expXp}
          onClose={() => setEditExp(null)}
          onSave={async (e) => {
            await saveExperience(e);
            setEditExp(null);
            await load();
          }}
        />
      )}
      {editEdu && (
        <EducationSheet
          initial={editEdu}
          xp={!editEdu.id && eduXp}
          onClose={() => setEditEdu(null)}
          onSave={async (f) => {
            await saveEducation(f);
            setEditEdu(null);
            await load();
          }}
        />
      )}
    </View>
  );
}

function ExperienceSheet({ initial, xp, onClose, onSave }: { initial: Experience; xp: boolean; onClose: () => void; onSave: (e: Experience) => Promise<void> }) {
  const [company, setCompany] = useState(initial.company);
  const [role, setRole] = useState(initial.roleTitle);
  const [type, setType] = useState<EmploymentType | null>(initial.employmentType);
  const [location, setLocation] = useState(initial.location ?? '');
  const [start, setStart] = useState(toMonth(initial.startDate));
  const [end, setEnd] = useState(toMonth(initial.endDate));
  const [current, setCurrent] = useState(Boolean(initial.id) && !initial.endDate);
  const [description, setDescription] = useState(initial.description ?? '');
  const [achievements, setAchievements] = useState(initial.achievements.join('\n'));
  const [skills, setSkills] = useState(initial.skills.join(', '));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    const s = parseMonth(start);
    const e = current ? null : parseMonth(end);
    if (!s) return setErr('Informe o início no formato MM/AAAA.');
    if (!current && !e) return setErr('Informe o fim (MM/AAAA) ou marque "Trabalho aqui atualmente".');
    if (e && e < s) return setErr('O fim não pode ser antes do início.');
    setBusy(true);
    setErr(null);
    try {
      await onSave({
        ...initial,
        company: company.trim(),
        roleTitle: role.trim(),
        employmentType: type,
        location: location.trim() || null,
        startDate: s,
        endDate: e,
        description: description.trim() || null,
        achievements: achievements.split('\n').map((a) => a.trim()).filter(Boolean).slice(0, 8),
        skills: splitList(skills).slice(0, 15),
      });
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
      setBusy(false);
    }
  };

  return (
    <Sheet title={initial.id ? 'Editar experiência' : 'Nova experiência'} onClose={onClose}>
      <Field label="Cargo" placeholder="Ex.: Analista de Dados Pleno" value={role} onChangeText={setRole} maxLength={120} />
      <Field label="Empresa" placeholder="Ex.: Acme" value={company} onChangeText={setCompany} maxLength={120} />
      <Text style={styles.label}>Tipo de vínculo (opcional)</Text>
      <View style={styles.chips}>
        {EMPLOYMENT.map((t) => (
          <Chip key={t.id} label={t.label} selected={type === t.id} onPress={() => setType(type === t.id ? null : t.id)} />
        ))}
      </View>
      <Field label="Cidade ou remoto (opcional)" placeholder="Ex.: São Paulo, SP" value={location} onChangeText={setLocation} maxLength={120} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Início" placeholder="MM/AAAA" value={start} onChangeText={(v) => setStart(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
        </View>
        <View style={{ flex: 1 }}>
          {current ? (
            <View>
              <Text style={styles.label}>Fim</Text>
              <Text style={styles.nowBox}>Atual</Text>
            </View>
          ) : (
            <Field label="Fim" placeholder="MM/AAAA" value={end} onChangeText={(v) => setEnd(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
          )}
        </View>
      </View>
      <Pressable onPress={() => setCurrent(!current)} accessibilityRole="checkbox" accessibilityState={{ checked: current }} style={styles.check}>
        <MaterialCommunityIcons name={current ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={current ? colors.growthDark : colors.muted} />
        <Text style={styles.text}>Trabalho aqui atualmente</Text>
      </Pressable>
      <Field label="O que você fazia" placeholder="Responsabilidades, time, ferramentas, clientes atendidos" value={description} onChangeText={setDescription} multiline maxLength={2000} />
      <Text style={styles.label}>Principais realizações (uma por linha)</Text>
      <TextInput
        value={achievements}
        onChangeText={setAchievements}
        multiline
        placeholder={'Ex.: Reduzi o tempo do relatório de 2 dias para 2 horas\nLiderei a migração para a nuvem'}
        placeholderTextColor={colors.muted}
        style={styles.area}
      />
      <Field label="Competências usadas (separadas por vírgula)" placeholder="Ex.: SQL, Negociação, Liderança" value={skills} onChangeText={setSkills} />
      <Text style={styles.hint}>Não publique dados internos, de clientes ou segredos da empresa.</Text>
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton title={xp ? 'Salvar · +25 XP' : 'Salvar'} loading={busy} disabled={role.trim().length < 2 || company.trim().length < 2} onPress={save} />
    </Sheet>
  );
}

function EducationSheet({ initial, xp, onClose, onSave }: { initial: Education; xp: boolean; onClose: () => void; onSave: (e: Education) => Promise<void> }) {
  const [course, setCourse] = useState(initial.course);
  const [institution, setInstitution] = useState(initial.institution);
  const [level, setLevel] = useState<EducationLevel>(initial.level);
  const [status, setStatus] = useState(initial.status);
  const [start, setStart] = useState(toMonth(initial.startDate));
  const [end, setEnd] = useState(toMonth(initial.endDate));
  const [description, setDescription] = useState(initial.description ?? '');
  const [skills, setSkills] = useState(initial.skills.join(', '));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if ((start && !parseMonth(start)) || (end && !parseMonth(end))) return setErr('Use datas no formato MM/AAAA.');
    const s = parseMonth(start);
    const e = parseMonth(end);
    if (s && e && e < s) return setErr('O fim não pode ser antes do início.');
    setBusy(true);
    setErr(null);
    try {
      await onSave({ ...initial, course: course.trim(), institution: institution.trim(), level, status, startDate: s, endDate: e, description: description.trim() || null, skills: splitList(skills).slice(0, 15) });
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
      setBusy(false);
    }
  };

  return (
    <Sheet title={initial.id ? 'Editar formação' : 'Nova formação'} onClose={onClose}>
      <Text style={styles.label}>Nível</Text>
      <View style={styles.chips}>
        {LEVELS.map((l) => (
          <Chip key={l.id} label={l.label} selected={level === l.id} onPress={() => setLevel(l.id)} />
        ))}
      </View>
      <Field label="Curso" placeholder="Ex.: Sistemas de Informação" value={course} onChangeText={setCourse} maxLength={120} />
      <Field label="Instituição" placeholder="Ex.: Universidade de São Paulo" value={institution} onChangeText={setInstitution} maxLength={120} />
      <Text style={styles.label}>Situação</Text>
      <View style={styles.chips}>
        {STATUS.map((s) => (
          <Chip key={s.id} label={s.label} selected={status === s.id} onPress={() => setStatus(s.id)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Início (opcional)" placeholder="MM/AAAA" value={start} onChangeText={(v) => setStart(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={status === 'cursando' ? 'Previsão de fim' : 'Conclusão'} placeholder="MM/AAAA" value={end} onChangeText={(v) => setEnd(maskMonth(v))} keyboardType="number-pad" maxLength={7} />
        </View>
      </View>
      <Field label="Destaques (opcional)" placeholder="TCC, projetos, prêmios, matérias principais" value={description} onChangeText={setDescription} multiline maxLength={1000} />
      <Field label="Competências desenvolvidas (separadas por vírgula)" placeholder="Ex.: Estatística, Python" value={skills} onChangeText={setSkills} />
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton title={xp ? 'Salvar · +25 XP' : 'Salvar'} loading={busy} disabled={course.trim().length < 2 || institution.trim().length < 2} onPress={save} />
    </Sheet>
  );
}

function Skills({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <View style={styles.skills}>
      {list.map((s) => (
        <Text key={s} style={styles.skill}>
          {s}
        </Text>
      ))}
    </View>
  );
}

function Small({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.small}>
      <MaterialCommunityIcons name={icon as never} size={15} color={colors.deepOcean} />
      <Text style={styles.smallText}>{label}</Text>
    </PressableScale>
  );
}

function Empty({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <MaterialCommunityIcons name={icon as never} size={28} color={colors.deepOceanLight} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  empty: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 10 },
  rail: { width: 30, alignItems: 'center' },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  dotNow: { backgroundColor: colors.growthDark },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  card: { flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 5, marginBottom: 12, ...shadow.card },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  org: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOceanLight },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  now: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.growthDark, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, overflow: 'hidden' },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  achievement: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  skill: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.deepOcean, backgroundColor: colors.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  small: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 99, backgroundColor: colors.soft },
  smallText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  levelTag: { fontFamily: fonts.bodySemi, fontSize: 10, letterSpacing: 0.8, color: '#0D9488' },
  statusTag: { fontFamily: fonts.bodySemi, fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, overflow: 'hidden' },
  statusDone: { backgroundColor: '#DCFCE7', color: colors.growthDark },
  statusOn: { backgroundColor: '#FEF3C7', color: colors.goldDark },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
  label: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean, marginBottom: -4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nowBox: { height: 52, marginTop: 6, borderRadius: radius.md, backgroundColor: '#DCFCE7', color: colors.growthDark, fontFamily: fonts.bodySemi, fontSize: 14, textAlign: 'center', textAlignVertical: 'center', lineHeight: 52, overflow: 'hidden' },
  area: { minHeight: 90, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontFamily: fonts.body, fontSize: 14, color: colors.deepOcean, backgroundColor: colors.white, textAlignVertical: 'top' },
});
