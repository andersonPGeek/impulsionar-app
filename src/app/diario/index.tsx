import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { JOURNAL_KINDS, kindInfo } from '@/game/journal';
import type { JournalEntry, JournalKind } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

/** Histórico do diário com busca e filtro por tipo (F05). */
export default function Diario() {
  const insets = useSafeAreaInsets();
  const { backend } = useGame();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<JournalKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const t = setTimeout(() => {
        backend
          .listJournal(search)
          .then((r) => alive && (setEntries(r), setError(null)))
          .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
      }, 250);
      return () => {
        alive = false;
        clearTimeout(t);
      };
    }, [backend, search]),
  );

  const list = (entries ?? []).filter((e) => !kind || e.kind === kind);

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        ListHeaderComponent={
          <>
            <ScreenHeader title="Meu diário" subtitle="Sua trajetória, registro por registro." />
            <View style={{ padding: 20, paddingBottom: 8 }}>
              <Field icon="magnify" placeholder="Buscar nos registros" value={search} onChangeText={setSearch} />
              <View style={styles.chips}>
                <Chip label="Todos" selected={!kind} onPress={() => setKind(null)} />
                {JOURNAL_KINDS.map((k) => (
                  <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
                ))}
              </View>
              {error && <Text style={styles.error}>{error}</Text>}
              {!entries && !error && <ActivityIndicator color={colors.growth} />}
              {entries && list.length === 0 && <Text style={styles.empty}>Nenhum registro ainda. Que tal contar sua última conquista? ✍️</Text>}
            </View>
          </>
        }
        renderItem={({ item, index }) => {
          const k = kindInfo(item.kind);
          return (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50).duration(260)} style={styles.card}>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: k.color + '22' }]}>
                  <MaterialCommunityIcons name={k.icon as never} size={20} color={k.color} />
                </View>
                <Text style={[styles.kind, { color: k.color }]}>{k.label}</Text>
                <Text style={styles.date}>{new Date(item.entryDate + 'T12:00:00').toLocaleDateString('pt-BR')}</Text>
              </View>
              <Text style={styles.text}>{item.body}</Text>
              {item.result && <Text style={styles.extra}>Resultado: {item.result}</Text>}
              {item.skills.length > 0 && (
                <View style={styles.skills}>
                  {item.skills.map((s) => (
                    <Text key={s} style={styles.skill}>
                      {s}
                    </Text>
                  ))}
                </View>
              )}
            </Animated.View>
          );
        }}
      />
      <PressableScale haptic onPress={() => router.push('/diario/novo')} style={[styles.fab, { bottom: insets.bottom + 20 }]} accessibilityLabel="Novo registro">
        <MaterialCommunityIcons name="plus" size={30} color={colors.white} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  error: { marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.danger },
  empty: { marginTop: 16, fontFamily: fonts.body, color: colors.muted, textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginHorizontal: 20, marginBottom: 12, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  kind: { fontFamily: fonts.headingBold, fontSize: 13, flex: 1 },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  text: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, marginTop: 10, lineHeight: 20 },
  extra: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.deepOcean, marginTop: 6 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  skill: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.deepOcean, backgroundColor: colors.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  fab: { position: 'absolute', right: 20, width: 62, height: 62, borderRadius: 31, backgroundColor: colors.growth, alignItems: 'center', justifyContent: 'center', ...shadow.glow },
});
