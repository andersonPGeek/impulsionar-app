import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import type { RadarActionType, RadarItem } from '@/lib/backend';
import { colors, fonts, radius, shadow } from '@/theme';
import { PressableScale } from './PressableScale';

type Props = { item: RadarItem; index: number; onAction: (a: RadarActionType) => Promise<unknown> };

/** Item do Radar (F13): resumo, "por que importa", fonte, salvar, descartar e confirmar leitura (+XP). */
export function RadarCard({ item, index, onAction }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const act = async (a: RadarActionType) => {
    setBusy(true);
    try {
      await onAction(a);
    } finally {
      setBusy(false);
    }
  };
  const date = new Date(item.publishedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

  return (
    <Animated.View entering={FadeInDown.delay(80 * index).springify()} layout={LinearTransition.springify()} style={styles.card}>
      <PressableScale onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={item.title} scaleTo={0.98}>
        <View style={styles.meta}>
          <Text style={styles.source}>
            {item.sourceName} · {date}
          </Text>
          {item.read && (
            <View style={styles.readTag}>
              <MaterialCommunityIcons name="check" size={12} color={colors.growthDark} />
              <Text style={styles.readText}>Lido</Text>
            </View>
          )}
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.summary} numberOfLines={open ? undefined : 2}>
          {item.summary}
        </Text>
      </PressableScale>
      {open && item.whyItMatters && (
        <View style={styles.why}>
          <Text style={styles.whyTitle}>💡 Por que isso importa para sua carreira?</Text>
          <Text style={styles.whyText}>{item.whyItMatters}</Text>
        </View>
      )}
      <View style={styles.actions}>
        {item.url && (
          <Action icon="open-in-new" label="Fonte" onPress={() => WebBrowser.openBrowserAsync(item.url!)} />
        )}
        <Action icon={item.saved ? 'bookmark' : 'bookmark-outline'} label={item.saved ? 'Salvo' : 'Salvar'} disabled={busy} onPress={() => act(item.saved ? 'remover_salvo' : 'salvar')} />
        <Action icon="close" label="Descartar" disabled={busy} onPress={() => act('descartar')} />
        <View style={{ flex: 1 }} />
        {!item.read && (
          <PressableScale haptic disabled={busy} onPress={() => act('ler')} style={styles.readBtn} accessibilityLabel="Li e foi relevante, ganhar 5 XP">
            <Text style={styles.readBtnText}>Li ✓ +5 XP</Text>
          </PressableScale>
        )}
      </View>
    </Animated.View>
  );
}

function Action({ icon, label, onPress, disabled }: { icon: string; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <PressableScale haptic onPress={onPress} disabled={disabled} accessibilityLabel={label} style={styles.action}>
      <MaterialCommunityIcons name={icon as never} size={18} color={colors.deepOcean} />
      <Text style={styles.actionText}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginBottom: 12, ...shadow.card },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  source: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  readTag: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  readText: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.growthDark },
  title: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean, marginTop: 6 },
  summary: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 4, lineHeight: 19 },
  why: { backgroundColor: '#F0FDF4', borderRadius: radius.md, padding: 10, marginTop: 10 },
  whyTitle: { fontFamily: fonts.headingSemi, fontSize: 13, color: colors.growthDark },
  whyText: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 4, lineHeight: 19 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 99, backgroundColor: colors.soft },
  actionText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.deepOcean },
  readBtn: { backgroundColor: colors.growth, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 99 },
  readBtnText: { fontFamily: fonts.headingBold, fontSize: 12, color: colors.white },
});
