import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { GameButton } from '@/components/GameButton';
import { effectiveTopics, MIN_SCORE, rankRadar, type RankedItem } from '@/game/radarRank';
import { TOPICS } from '@/game/topics';
import type { RadarItem } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

type Tab = 'novas' | 'explorar' | 'salvas' | 'lidas';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'novas', label: 'Para você', icon: 'radar' },
  { id: 'explorar', label: 'Explorar', icon: 'compass-outline' },
  { id: 'salvas', label: 'Salvas', icon: 'bookmark-outline' },
  { id: 'lidas', label: 'Lidas', icon: 'check-circle-outline' },
];

/** Radar Impulsionar (F13): novidades com fonte, salvas para depois e histórico de leituras. */
export default function Radar() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard, setRadarTopics } = useGame();
  const params = useLocalSearchParams<{ interesses?: string }>();
  const [items, setItems] = useState<RadarItem[] | null>(null);
  const [editing, setEditing] = useState(params.interesses === '1');
  const [tab, setTab] = useState<Tab>('novas');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await backend.listRadar());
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

  const all: RankedItem[] = rankRadar(items ?? [], dashboard);
  const list =
    tab === 'novas'
      ? all.filter((i) => !i.dismissed && !i.read && i.score >= MIN_SCORE).slice(0, 15)
      : tab === 'explorar'
        ? all.filter((i) => !i.dismissed && !i.read).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        : all.filter((i) => (tab === 'salvas' ? i.saved : i.read));
  const topics = effectiveTopics(dashboard);
  const reads = dashboard?.readsCount ?? all.filter((i) => i.read).length;
  const nextGoal = reads < 5 ? 5 : reads < 25 ? 25 : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.growth} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        ListHeaderComponent={
          <>
            <ScreenHeader
              title="Radar"
              subtitle="Novidades do mercado que importam para a sua carreira."
              right={
                <PressableScale haptic onPress={() => setEditing(true)} accessibilityLabel="Meus interesses" style={styles.tuneBtn}>
                  <MaterialCommunityIcons name="tune-variant" size={18} color={colors.white} />
                  <Text style={styles.tuneText}>Interesses</Text>
                </PressableScale>
              }
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.following}>
              <Text style={styles.followingLabel}>Seguindo:</Text>
              {topics.map((t) => (
                <Text key={t} style={styles.followingTopic}>
                  #{TOPICS.find((x) => x.id === t)?.label ?? t}
                </Text>
              ))}
            </ScrollView>
            <View style={styles.stats}>
              <View style={styles.statBox}>
                <MaterialCommunityIcons name="book-open-variant" size={20} color={colors.purple} />
                <Text style={styles.statNum}>{reads}</Text>
                <Text style={styles.statLabel}>leituras confirmadas</Text>
              </View>
              {nextGoal && (
                <View style={[styles.statBox, { flex: 1.4 }]}>
                  <Text style={styles.statLabel}>Próxima medalha</Text>
                  <Text style={styles.statGoal}>{nextGoal === 5 ? 'Mente curiosa' : 'Sempre atualizado'}</Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.min(100, (reads / nextGoal) * 100)}%` }]} />
                  </View>
                  <Text style={styles.statLabel}>
                    {reads}/{nextGoal}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.tabs}>
              {TABS.map((t) => (
                <Chip key={t.id} icon={t.icon} label={t.label} selected={tab === t.id} onPress={() => setTab(t.id)} />
              ))}
            </View>
            {error && <Text style={styles.error}>{error}</Text>}
            {!items && !error && <ActivityIndicator color={colors.growth} style={{ marginTop: 24 }} />}
          </>
        }
        ListEmptyComponent={
          items ? (
            <Text style={styles.empty}>
              {tab === 'novas'
                ? 'Você está em dia com seus interesses! Novas notícias chegam ao longo do dia. Veja também a aba Explorar. 📡'
                : tab === 'explorar'
                  ? 'Nenhuma notícia nova no momento.'
                : tab === 'salvas'
                  ? 'Nada salvo ainda. Toque em "Salvar" numa notícia para ler depois.'
                  : 'Nenhuma leitura confirmada ainda.'}
            </Text>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeIn.delay(Math.min(index, 8) * 40).duration(220)} style={{ paddingHorizontal: 20 }}>
            <PressableScale onPress={() => router.push(`/radar/${item.id}` as Href)} scaleTo={0.98} accessibilityLabel={item.title} style={styles.card}>
              <View style={styles.meta}>
                <Text style={styles.source} numberOfLines={1}>
                  {item.sourceName} · {new Date(item.publishedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </Text>
                {item.read ? (
                  <Tag icon="check" text="Lida" color={colors.growthDark} bg="#DCFCE7" />
                ) : item.saved ? (
                  <Tag icon="bookmark" text="Salva" color={colors.deepOcean} bg="#E0ECF8" />
                ) : (
                  <Tag icon="star-four-points" text="+5 XP" color={colors.goldDark} bg="#FEF3C7" />
                )}
              </View>
              {tab === 'novas' && item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.summary} numberOfLines={2}>
                {item.summary}
              </Text>
              {(item.topics ?? []).length > 0 && (
                <View style={styles.topics}>
                  {item.topics!.slice(0, 3).map((t) => (
                    <Text key={t} style={styles.topic}>
                      #{TOPICS.find((x) => x.id === t)?.label ?? t}
                    </Text>
                  ))}
                </View>
              )}
            </PressableScale>
          </Animated.View>
        )}
      />
      {editing && (
        <InterestsSheet
          initial={dashboard?.profile.radarTopics.length ? dashboard.profile.radarTopics : topics}
          onClose={() => setEditing(false)}
          onSave={async (t) => {
            await setRadarTopics(t);
            setEditing(false);
            setTab('novas');
          }}
        />
      )}
    </View>
  );
}

function InterestsSheet({ initial, onClose, onSave }: { initial: string[]; onClose: () => void; onSave: (t: string[]) => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const [sel, setSel] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 12 ? s : [...s, id]));
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>Meus interesses</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Fechar" style={styles.closeX}>
              <MaterialCommunityIcons name="close" size={22} color={colors.deepOcean} />
            </Pressable>
          </View>
          <Text style={styles.sheetSub}>Escolha os temas que você quer acompanhar. O Radar prioriza eles, sua área, seu cargo e seu objetivo.</Text>
          <ScrollView contentContainerStyle={styles.topicGrid}>
            {TOPICS.map((t) => (
              <Chip key={t.id} icon={t.icon} label={t.label} selected={sel.includes(t.id)} onPress={() => toggle(t.id)} />
            ))}
          </ScrollView>
          {err && <Text style={styles.error}>{err}</Text>}
          <GameButton
            title={`Salvar ${sel.length} ${sel.length === 1 ? 'tema' : 'temas'}`}
            disabled={sel.length === 0}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              setErr(null);
              try {
                await onSave(sel);
              } catch (e) {
                setErr(e instanceof Error ? e.message : String(e));
              } finally {
                setBusy(false);
              }
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

function Tag({ icon, text, color, bg }: { icon: string; text: string; color: string; bg: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon as never} size={12} color={color} />
      <Text style={[styles.tagText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tuneBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)' },
  tuneText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white },
  following: { gap: 8, paddingHorizontal: 20, paddingTop: 14, alignItems: 'center' },
  followingLabel: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  followingTopic: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.purple, backgroundColor: '#F3E8FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  reason: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.purple, marginTop: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.soft, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: '85%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 20, color: colors.deepOcean },
  sheetSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  closeX: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 4 },
  stats: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 16 },
  statBox: { flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 2, ...shadow.card },
  statNum: { fontFamily: fonts.heading, fontSize: 24, color: colors.deepOcean },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  statGoal: { fontFamily: fonts.headingBold, fontSize: 14, color: colors.deepOcean },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden', marginVertical: 6 },
  fill: { height: '100%', backgroundColor: colors.purple, borderRadius: 4 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, marginTop: 16, marginBottom: 12 },
  error: { color: colors.danger, paddingHorizontal: 20, fontFamily: fonts.bodyMedium },
  empty: { textAlign: 'center', color: colors.muted, fontFamily: fonts.body, padding: 32, lineHeight: 20 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginBottom: 12, ...shadow.card },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  source: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 11 },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean, marginTop: 6 },
  summary: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 4, lineHeight: 19 },
  topics: { flexDirection: 'row', gap: 8, marginTop: 8 },
  topic: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.purple },
});
