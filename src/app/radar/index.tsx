import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { RadarItem } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

type Tab = 'novas' | 'salvas' | 'lidas';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'novas', label: 'Para você', icon: 'radar' },
  { id: 'salvas', label: 'Salvas', icon: 'bookmark-outline' },
  { id: 'lidas', label: 'Lidas', icon: 'check-circle-outline' },
];

/** Radar Impulsionar (F13): novidades com fonte, salvas para depois e histórico de leituras. */
export default function Radar() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard } = useGame();
  const [items, setItems] = useState<RadarItem[] | null>(null);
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

  const all = items ?? [];
  const list = all.filter((i) => (tab === 'novas' ? !i.dismissed && !i.read : tab === 'salvas' ? i.saved : i.read));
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
            <ScreenHeader title="Radar" subtitle="Novidades do mercado que importam para a sua carreira." />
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
                ? 'Você está em dia! Novas notícias chegam ao longo do dia. 📡'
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
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.summary} numberOfLines={2}>
                {item.summary}
              </Text>
              {(item.topics ?? []).length > 0 && (
                <View style={styles.topics}>
                  {item.topics!.slice(0, 3).map((t) => (
                    <Text key={t} style={styles.topic}>
                      #{t}
                    </Text>
                  ))}
                </View>
              )}
            </PressableScale>
          </Animated.View>
        )}
      />
    </View>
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
