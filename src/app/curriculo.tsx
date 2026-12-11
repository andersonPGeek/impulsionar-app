import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Sheet } from '@/components/Sheet';
import type { CvContact } from '@/lib/backend';
import { buildCv, loadCvSources, type CvData, type CvEntry, type CvSources } from '@/lib/cv';
import { useGame } from '@/lib/game';
import { cvHtml, exportPdf } from '@/lib/pdf';
import { colors, fonts, radius, shadow } from '@/theme';

const MISSING_HREF: Record<CvData['missing'][number]['key'], Href | null> = {
  resumo: null,
  trajetoria: '/trajetoria' as Href,
  formacao: '/trajetoria?aba=formacao' as Href,
  projetos: '/portfolio' as Href,
  swot: '/swot' as Href,
  competencias: '/competencias' as Href,
};

/** Currículo vivo (F14): montado com tudo que a pessoa registra no app; exporta em PDF. */
export default function Curriculo() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard: d, reload } = useGame();
  const [src, setSrc] = useState<CvSources | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState<'pdf' | 'resumo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editContact, setEditContact] = useState(false);

  const load = useCallback(async () => {
    try {
      setSrc(await loadCvSources(backend));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [backend]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const p = d?.profile;
  const text = summary ?? p?.cvSummary ?? '';
  const cv = src ? buildCv(d, src, text) : null;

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
    if (!cv) return;
    setBusy('pdf');
    setError(null);
    try {
      await exportPdf(cvHtml(cv), { title: 'Meu currículo', fileName: `Curriculo ${cv.name}` });
    } catch (e) {
      setError(`Não foi possível gerar o PDF: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const contactLine = cv
    ? [
        cv.contact.city && { icon: 'map-marker', text: cv.contact.city },
        cv.contact.email && { icon: 'email-outline', text: cv.contact.email },
        cv.contact.phone && { icon: 'phone', text: cv.contact.phone },
        cv.contact.linkedin && { icon: 'linkedin', text: cv.contact.linkedin },
      ].filter(Boolean)
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Currículo vivo" subtitle="Montado sozinho com sua trajetória, formação, projetos, competências e conquistas." />
        <View style={styles.body}>
          <GameButton title="Baixar em PDF" loading={busy === 'pdf'} disabled={!cv} icon={<MaterialCommunityIcons name="file-pdf-box" size={20} color={colors.white} />} onPress={pdf} />
          {error && <Text style={styles.error}>{error}</Text>}

          {cv && cv.missing.length > 0 && (
            <View style={styles.missing}>
              <View style={styles.row}>
                <MaterialCommunityIcons name="progress-check" size={18} color={colors.purple} />
                <Text style={styles.missingTitle}>Complete seu currículo ({6 - cv.missing.length}/6 seções)</Text>
              </View>
              {cv.missing.map((m) => {
                const href = MISSING_HREF[m.key];
                return (
                  <PressableScale key={m.key} onPress={() => (href ? router.push(href) : undefined)} accessibilityLabel={`Completar ${m.label}`} style={styles.missingRow}>
                    <MaterialCommunityIcons name="plus-circle-outline" size={16} color={colors.purple} />
                    <Text style={styles.missingText}>{m.label}</Text>
                    {href && <MaterialCommunityIcons name="chevron-right" size={18} color={colors.purple} />}
                  </PressableScale>
                );
              })}
            </View>
          )}

          {!cv ? (
            <ActivityIndicator color={colors.growth} />
          ) : (
            <View style={styles.paper}>
              <Text style={styles.name}>{cv.name}</Text>
              <Text style={styles.headline}>{cv.headline}</Text>
              <PressableScale onPress={() => setEditContact(true)} accessibilityLabel="Editar dados de contato" style={styles.contact}>
                {contactLine.length ? (
                  contactLine.map((c) =>
                    c ? (
                      <View key={c.icon} style={styles.contactItem}>
                        <MaterialCommunityIcons name={c.icon as never} size={13} color={colors.deepOceanLight} />
                        <Text style={styles.contactText}>{c.text}</Text>
                      </View>
                    ) : null,
                  )
                ) : (
                  <Text style={styles.contactAdd}>+ Adicionar cidade, e-mail, telefone ou LinkedIn</Text>
                )}
                <MaterialCommunityIcons name="pencil-outline" size={14} color={colors.muted} />
              </PressableScale>
              <View style={styles.bar} />

              <Section title="Resumo" icon="account-tie" />
              <Field placeholder="Escreva 2 ou 3 frases sobre você, seus pontos fortes e o que busca." value={text} onChangeText={setSummary} multiline maxLength={1200} />
              {summary !== null && summary !== (p?.cvSummary ?? '') && <GameButton title="Salvar resumo" variant="primary" loading={busy === 'resumo'} onPress={saveSummary} />}

              {cv.goal && (
                <>
                  <Section title="Objetivo" icon="bullseye-arrow" />
                  <Text style={styles.text}>{cv.goal}</Text>
                </>
              )}

              <Entries title="Experiência profissional" icon="briefcase-variant" list={cv.experiences} edit="/trajetoria" />
              <Entries title="Formação acadêmica" icon="school" list={cv.education} edit="/trajetoria?aba=formacao" />
              <Entries title="Cursos e certificações" icon="certificate" list={cv.courses} edit="/trajetoria?aba=formacao" />
              <Entries title="Projetos e resultados" icon="rocket-launch" list={cv.projects} edit="/portfolio" />

              {(cv.technical.length > 0 || cv.behavioral.length > 0 || cv.skills.length > 0) && (
                <>
                  <Section title="Competências" icon="tools" edit="/competencias" />
                  {cv.technical.length > 0 && <Chips label="Técnicas com evidência" list={cv.technical} ok />}
                  {cv.behavioral.length > 0 && <Chips label="Comportamentais com evidência" list={cv.behavioral} ok />}
                  {cv.skills.length > 0 && <Chips label="Outras habilidades" list={cv.skills} />}
                </>
              )}

              {cv.strengths.length > 0 && (
                <>
                  <Section title="Pontos fortes" icon="head-lightbulb" edit="/swot" />
                  {cv.strengths.map((s) => (
                    <View key={s} style={styles.bullet}>
                      <MaterialCommunityIcons name="check-circle" size={14} color={colors.growthDark} />
                      <Text style={[styles.text, { flex: 1 }]}>{s}</Text>
                    </View>
                  ))}
                </>
              )}

              {cv.recognitions.length > 0 && (
                <>
                  <Section title="Reconhecimentos recebidos" icon="message-star" edit="/feedbacks" />
                  {cv.recognitions.map((r) => (
                    <View key={r.text} style={styles.quote}>
                      <Text style={styles.text}>“{r.text}”</Text>
                      <Text style={styles.small}>— {r.from}</Text>
                    </View>
                  ))}
                </>
              )}

              {cv.medals.length > 0 && (
                <>
                  <Section title="Conquistas na plataforma" icon="medal" />
                  <View style={styles.chips}>
                    {cv.medals.map((m) => (
                      <View key={m.code} style={[styles.chip, styles.medal]}>
                        <MaterialCommunityIcons name={m.icon as never} size={14} color={colors.goldDark} />
                        <Text style={styles.chipText}>{m.name}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
      {editContact && (
        <ContactSheet
          initial={p?.cvContact ?? {}}
          onClose={() => setEditContact(false)}
          onSave={async (c) => {
            await backend.setCvContact(c);
            await reload();
            setEditContact(false);
          }}
        />
      )}
    </View>
  );
}

function Section({ title, icon, edit }: { title: string; icon: string; edit?: string }) {
  return (
    <View style={styles.section}>
      <MaterialCommunityIcons name={icon as never} size={14} color={colors.growthDark} />
      <Text style={styles.sectionText}>{title.toUpperCase()}</Text>
      {edit && (
        <PressableScale onPress={() => router.push(edit as Href)} accessibilityLabel={`Editar ${title}`} style={{ padding: 2 }}>
          <MaterialCommunityIcons name="pencil-outline" size={15} color={colors.muted} />
        </PressableScale>
      )}
    </View>
  );
}

function Entries({ title, icon, list, edit }: { title: string; icon: string; list: CvEntry[]; edit: string }) {
  if (!list.length) return null;
  return (
    <View>
      <Section title={title} icon={icon} edit={edit} />
      {list.map((i) => (
        <View key={i.id} style={styles.item}>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>{i.title}</Text>
            <Text style={styles.period}>{i.period}</Text>
          </View>
          {(i.org || i.tag) && <Text style={styles.org}>{[i.org, i.tag].filter(Boolean).join(' · ')}</Text>}
          {i.text && <Text style={styles.text}>{i.text}</Text>}
          {i.bullets.map((b) => (
            <View key={b} style={styles.bullet}>
              <Text style={styles.text}>•</Text>
              <Text style={[styles.text, { flex: 1 }]}>{b}</Text>
            </View>
          ))}
          {i.result && <Text style={styles.result}>Resultado: {i.result}</Text>}
        </View>
      ))}
    </View>
  );
}

function Chips({ label, list, ok }: { label: string; list: string[]; ok?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.sub}>{label}</Text>
      <View style={styles.chips}>
        {list.map((s) => (
          <View key={s} style={[styles.chip, ok && styles.chipOk]}>
            {ok && <MaterialCommunityIcons name="check" size={12} color={colors.growthDark} />}
            <Text style={styles.chipText}>{s}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ContactSheet({ initial, onClose, onSave }: { initial: CvContact; onClose: () => void; onSave: (c: CvContact) => Promise<void> }) {
  const [c, setC] = useState<CvContact>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof CvContact) => (v: string) => setC((x) => ({ ...x, [k]: v }));
  const save = async () => {
    if (c.email && !/^\S+@\S+\.\S+$/.test(c.email.trim())) return setErr('Confira o e-mail.');
    setBusy(true);
    try {
      await onSave(c);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };
  return (
    <Sheet title="Dados de contato" onClose={onClose}>
      <Text style={styles.text}>Aparecem só no seu currículo. Preencha apenas o que quiser mostrar.</Text>
      <Field label="Cidade" icon="map-marker" placeholder="Ex.: Campinas, SP" value={c.city ?? ''} onChangeText={set('city')} maxLength={80} />
      <Field label="E-mail" icon="email-outline" placeholder="voce@exemplo.com" value={c.email ?? ''} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" maxLength={120} />
      <Field label="Telefone" icon="phone" placeholder="(11) 90000-0000" value={c.phone ?? ''} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={30} />
      <Field label="LinkedIn" icon="linkedin" placeholder="linkedin.com/in/seu-perfil" value={c.linkedin ?? ''} onChangeText={set('linkedin')} autoCapitalize="none" maxLength={120} />
      {err && <Text style={styles.error}>{err}</Text>}
      <GameButton title="Salvar" loading={busy} onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, textAlign: 'center' },
  missing: { backgroundColor: '#FAF5FF', borderRadius: radius.lg, padding: 14, gap: 6, borderWidth: 1, borderColor: '#E9D5FF' },
  missingTitle: { fontFamily: fonts.headingBold, fontSize: 14, color: colors.purple },
  missingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  missingText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.deepOcean },
  paper: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 18, gap: 8, ...shadow.card },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepOcean },
  headline: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  contact: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingVertical: 2 },
  contactItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  contactText: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft },
  contactAdd: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.growthDark },
  bar: { height: 3, backgroundColor: colors.growth, borderRadius: 2, marginVertical: 4 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  sectionText: { flex: 1, fontFamily: fonts.headingBold, fontSize: 11, letterSpacing: 1.5, color: colors.growthDark },
  sub: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, marginTop: 4 },
  text: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  small: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  item: { gap: 2, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemTitle: { flex: 1, fontFamily: fonts.headingBold, fontSize: 14, color: colors.deepOcean },
  period: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, maxWidth: '45%', textAlign: 'right' },
  org: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOceanLight },
  result: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.growthDark },
  bullet: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  quote: { borderLeftWidth: 3, borderLeftColor: colors.growth, paddingLeft: 10, paddingVertical: 2, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  chipOk: { borderColor: '#86EFAC', backgroundColor: '#F0FDF4' },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  medal: { borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
});
