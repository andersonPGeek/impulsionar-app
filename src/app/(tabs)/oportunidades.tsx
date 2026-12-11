import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { FloatingParticles } from '@/components/FloatingParticles';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import { demoJobs, type JobMatch, type JobsState } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

type Filter = 'todas' | 'salvas';

/** Aba Vagas: só vagas ligadas ao cargo-meta, com o porquê e o que falta. */
export default function Oportunidades() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard: d, reload } = useGame();
  const role = d?.goal?.targetRole || d?.goal?.title;
  const prefs = d?.profile.jobPrefs ?? {};
  const [state, setState] = useState<JobsState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('todas');
  const [editPrefs, setEditPrefs] = useState(false);

  const load = useCallback(
    async (force = false) => {
      if (!role) return;
      setLoading(true);
      setError(null);
      try {
        let s = await backend.listJobs();
        if (force || !s.refreshedAt) {
          const r = await backend.refreshJobs(force);
          s = { ...(await backend.listJobs()), providerReady: r.providerReady };
        }
        // Sem plataforma ligada no servidor: mostra exemplos (já filtrados pelo objetivo) para ver a tela.
        if (!s.providerReady && s.matches.length === 0 && d?.goal) s = { ...s, matches: demoJobs(d.goal, prefs) };
        setState(s);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [backend, role],
  );

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => {
      if (alive) load();
    });
    return () => {
      alive = false;
    };
  }, [load, prefs.cidade, prefs.remoto]);

  const dismiss = async (j: JobMatch) => {
    setState((s) => (s ? { ...s, matches: s.matches.filter((x) => x.id !== j.id) } : s));
    await backend.dismissJob(j.id).catch(() => {});
  };
  const toggleSave = async (j: JobMatch) => {
    setState((s) => (s ? { ...s, matches: s.matches.map((x) => (x.id === j.id ? { ...x, saved: !x.saved } : x)) } : s));
    await backend.saveJob(j.id, !j.saved).catch(() => {});
    reload().catch(() => {});
  };

  const list = (state?.matches ?? []).filter((j) => filter === 'todas' || j.saved);
  const example = state ? !state.providerReady : false;

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => load(true)} tintColor={colors.growth} />}>
        <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <FloatingParticles count={6} height={170} />
          <View style={styles.heroRow}>
            <View style={styles.heroIcon}>
              <MaterialCommunityIcons name="briefcase-variant" size={26} color={colors.deepOcean} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Vagas para você</Text>
              <Text style={styles.heroSub} numberOfLines={2}>
                {role ? `Só vagas ligadas a ${role}` : 'Defina seu objetivo para ver vagas'}
              </Text>
            </View>
          </View>
          {role && (
            <PressableScale onPress={() => setEditPrefs(true)} accessibilityLabel="Onde procurar vagas" style={styles.prefs}>
              <MaterialCommunityIcons name="map-marker" size={16} color={colors.growthLight} />
              <Text style={styles.prefsText} numberOfLines={1}>
                {prefs.cidade?.trim() || 'Todo o Brasil'}
                {prefs.remoto ? ' · aceita remoto' : ''}
              </Text>
              <MaterialCommunityIcons name="pencil" size={14} color="rgba(255,255,255,0.8)" />
            </PressableScale>
          )}
        </LinearGradient>

        <View style={styles.body}>
          {!role && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Primeiro, seu norte</Text>
              <Text style={styles.cardText}>As vagas aparecem filtradas pelo cargo que você quer alcançar. Vagas sem relação com o seu objetivo não aparecem.</Text>
              <GameButton title="Definir objetivo" icon="flag-variant" onPress={() => router.push('/objetivo')} />
            </View>
          )}

          {role && example && (
            <View style={styles.banner}>
              <MaterialCommunityIcons name="information" size={18} color={colors.deepOceanLight} />
              <Text style={styles.bannerText}>
                Estas são vagas de exemplo para você ver como funciona. As vagas reais chegam quando as plataformas de vagas forem conectadas.
              </Text>
            </View>
          )}

          {role && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="Todas" selected={filter === 'todas'} onPress={() => setFilter('todas')} />
              <Chip label="Salvas" icon="bookmark" selected={filter === 'salvas'} onPress={() => setFilter('salvas')} />
            </View>
          )}

          {loading && (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.growth} />
              <Text style={styles.loadingText}>Procurando vagas que combinam com seu objetivo…</Text>
            </View>
          )}
          {error && <Text style={styles.error}>{error}</Text>}

          {role && state && !loading && list.length === 0 && (
            <View style={styles.card}>
              <MaterialCommunityIcons name="magnify-close" size={32} color={colors.muted} />
              <Text style={styles.cardTitle}>{filter === 'salvas' ? 'Nenhuma vaga salva' : 'Nenhuma vaga aderente agora'}</Text>
              <Text style={styles.cardText}>
                {filter === 'salvas'
                  ? 'Toque no marcador de uma vaga para guardá-la aqui.'
                  : 'Preferimos não mostrar vagas sem relação com o seu objetivo. Tente ampliar a região ou aceitar vagas remotas, e volte amanhã: a busca é atualizada todo dia.'}
              </Text>
            </View>
          )}

          {list.map((j) => (
            <Animated.View key={j.id} entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} layout={LinearTransition}>
              <JobCard job={j} onDismiss={() => dismiss(j)} onSave={() => toggleSave(j)} />
            </Animated.View>
          ))}

          {role && state?.refreshedAt && !example && (
            <Text style={styles.footer}>
              Atualizado em {new Date(state.refreshedAt).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}. Fontes: Jooble e Careerjet.
            </Text>
          )}
        </View>
      </ScrollView>

      {editPrefs && (
        <PrefsSheet
          initial={prefs}
          onClose={() => setEditPrefs(false)}
          onSave={async (p) => {
            await backend.setJobPrefs(p);
            setEditPrefs(false);
            await reload();
          }}
        />
      )}
    </View>
  );
}

function JobCard({ job: j, onDismiss, onSave }: { job: JobMatch; onDismiss: () => void; onSave: () => void }) {
  const tone = j.score >= 85 ? { c: colors.growthDark, bg: '#DCFCE7' } : { c: colors.goldDark, bg: '#FEF3C7' };
  return (
    <View style={styles.job}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.jobTitle}>{j.title}</Text>
          <Text style={styles.jobMeta} numberOfLines={1}>
            {[j.company, j.location].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={[styles.score, { backgroundColor: tone.bg }]}>
          <Text style={[styles.scoreNum, { color: tone.c }]}>{j.score}%</Text>
          <Text style={[styles.scoreLabel, { color: tone.c }]}>aderente</Text>
        </View>
      </View>
      {j.reason && (
        <View style={styles.why}>
          <MaterialCommunityIcons name="bullseye-arrow" size={16} color={colors.purple} />
          <Text style={styles.whyText}>{j.reason}</Text>
        </View>
      )}
      {(j.skillsHave.length > 0 || j.skillsMissing.length > 0) && (
        <View style={styles.skills}>
          {j.skillsHave.map((s) => (
            <View key={`h${s}`} style={[styles.skill, { backgroundColor: '#DCFCE7' }]}>
              <MaterialCommunityIcons name="check" size={12} color={colors.growthDark} />
              <Text style={[styles.skillText, { color: colors.growthDark }]}>{s}</Text>
            </View>
          ))}
          {j.skillsMissing.map((s) => (
            <PressableScale key={`m${s}`} onPress={() => router.push('/competencias' as Href)} accessibilityLabel={`Desenvolver ${s}`} style={[styles.skill, { backgroundColor: '#FEF3C7' }]}>
              <MaterialCommunityIcons name="arrow-up-bold" size={12} color={colors.goldDark} />
              <Text style={[styles.skillText, { color: colors.goldDark }]}>{s}</Text>
            </PressableScale>
          ))}
        </View>
      )}
      {j.snippet && (
        <Text style={styles.snippet} numberOfLines={3}>
          {j.snippet}
        </Text>
      )}
      {j.salary && <Text style={styles.salary}>{j.salary}</Text>}
      <View style={styles.actions}>
        <PressableScale onPress={onDismiss} accessibilityLabel="Não tem a ver comigo" style={styles.ghost}>
          <MaterialCommunityIcons name="thumb-down-outline" size={16} color={colors.muted} />
          <Text style={styles.ghostText}>Não tem a ver</Text>
        </PressableScale>
        <PressableScale haptic onPress={onSave} accessibilityLabel={j.saved ? 'Remover dos salvos' : 'Salvar vaga'} style={styles.iconBtn}>
          <MaterialCommunityIcons name={j.saved ? 'bookmark' : 'bookmark-outline'} size={20} color={colors.deepOcean} />
        </PressableScale>
        {j.link ? (
          <PressableScale onPress={() => WebBrowser.openBrowserAsync(j.link!)} accessibilityLabel="Ver vaga completa" style={styles.open}>
            <Text style={styles.openText}>Ver vaga</Text>
            <MaterialCommunityIcons name="open-in-new" size={16} color={colors.white} />
          </PressableScale>
        ) : (
          <View style={[styles.open, { backgroundColor: colors.border }]}>
            <Text style={[styles.openText, { color: colors.muted }]}>Exemplo</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function PrefsSheet({ initial, onClose, onSave }: { initial: { cidade?: string; remoto?: boolean }; onClose: () => void; onSave: (p: { cidade?: string; remoto?: boolean }) => Promise<void> }) {
  const [cidade, setCidade] = useState(initial.cidade ?? '');
  const [remoto, setRemoto] = useState(Boolean(initial.remoto));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet title="Onde procurar" onClose={onClose}>
      <Field label="Cidade" icon="map-marker" placeholder="Ex.: São Paulo, SP (vazio = todo o Brasil)" value={cidade} onChangeText={(v) => setCidade(v.slice(0, 80))} />
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Também quero vagas remotas</Text>
        <Switch value={remoto} onValueChange={setRemoto} trackColor={{ true: colors.growth, false: colors.border }} thumbColor={colors.white} />
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      <GameButton
        title="Salvar"
        icon="check"
        loading={saving}
        onPress={async () => {
          setSaving(true);
          setError(null);
          try {
            await onSave({ cidade: cidade.trim() || undefined, remoto });
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
            setSaving(false);
          }
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  heroSub: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  prefs: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  prefsText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white, maxWidth: 240 },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 18, gap: 10, alignItems: 'flex-start', ...shadow.card },
  cardTitle: { fontFamily: fonts.headingBold, fontSize: 17, color: colors.deepOcean },
  cardText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, lineHeight: 20 },
  banner: { flexDirection: 'row', gap: 8, backgroundColor: '#E0ECF8', borderRadius: radius.lg, padding: 12 },
  bannerText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.deepOcean, lineHeight: 18 },
  loading: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  loadingText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted, textAlign: 'center' },
  error: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.danger },
  job: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 16, gap: 10, ...shadow.card, shadowOpacity: 0.08 },
  jobTitle: { fontFamily: fonts.headingBold, fontSize: 16, color: colors.deepOcean },
  jobMeta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  score: { borderRadius: radius.lg, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', alignSelf: 'flex-start' },
  scoreNum: { fontFamily: fonts.heading, fontSize: 16 },
  scoreLabel: { fontFamily: fonts.bodySemi, fontSize: 10 },
  why: { flexDirection: 'row', gap: 6, backgroundColor: '#F3E8FF', borderRadius: radius.md, padding: 10 },
  whyText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: '#6B21A8', lineHeight: 18 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  skillText: { fontFamily: fonts.bodySemi, fontSize: 12 },
  snippet: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, lineHeight: 19 },
  salary: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.growthDark },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 4, marginRight: 'auto' },
  ghostText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  open: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.deepOcean, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10 },
  openText: { fontFamily: fonts.headingSemi, fontSize: 13, color: colors.white },
  footer: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.deepOcean, flex: 1 },
});
