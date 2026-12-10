import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/Chip';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { archetypeById, parseAvatar } from '@/game/avatars';
import { useGame } from '@/lib/game';
import { applyReminders, DEFAULT_REMINDERS, loadReminders, type ReminderPrefs } from '@/lib/reminders';
import { useSession } from '@/lib/session';
import { colors, fonts, radius, shadow } from '@/theme';

const SITUATION: Record<string, string> = {
  empregado: 'Trabalhando',
  transicao: 'Em transição',
  buscando: 'Buscando oportunidade',
  estudante: 'Estudante',
  autonomo: 'Autônomo(a)',
};

export default function Perfil() {
  const insets = useSafeAreaInsets();
  const { dashboard } = useGame();
  const { signOut, demo, session } = useSession();
  const p = dashboard?.profile;
  const av = parseAvatar(p?.avatar);
  const [rem, setRem] = useState<ReminderPrefs>(DEFAULT_REMINDERS);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    loadReminders().then(setRem);
  }, []);

  const update = async (next: ReminderPrefs) => {
    setRem(next);
    const ok = await applyReminders(next).catch(() => false);
    setNote(ok ? 'Lembretes atualizados ✅' : 'Sem permissão de notificações. Libere nas configurações do celular.');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.soft }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <ScreenHeader title="Meu perfil" />
      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(260)} style={styles.card}>
          <PressableScale haptic onPress={() => router.push('/avatar')} style={{ alignItems: 'center' }} accessibilityLabel="Trocar avatar">
            <Avatar archetype={av?.archetype} tone={av?.tone} size={110} animated />
            <View style={styles.editBadge}>
              <MaterialCommunityIcons name="pencil" size={16} color={colors.white} />
            </View>
          </PressableScale>
          <Text style={styles.name}>{p?.displayName ?? 'Você'}</Text>
          <Text style={styles.sub}>{av ? archetypeById(av.archetype).name : 'Escolha seu avatar'}</Text>
          <Text style={styles.meta}>
            {[p?.jobTitle, p?.area, p?.situation ? SITUATION[p.situation] : null].filter(Boolean).join(' · ') || 'Complete seu perfil na Home'}
          </Text>
          {!demo && session?.user.email && <Text style={styles.meta}>{session.user.email}</Text>}
        </Animated.View>

        <Text style={styles.section}>Lembretes</Text>
        <View style={styles.card2}>
          <Row label="Check-in diário" value={rem.daily} onChange={(v) => update({ ...rem, daily: v })} />
          {rem.daily && (
            <View style={styles.hours}>
              {[8, 12, 19, 21].map((h) => (
                <Chip key={h} label={`${h}h`} selected={rem.hour === h} onPress={() => update({ ...rem, hour: h })} />
              ))}
            </View>
          )}
          <Row label="Resumo semanal (segunda, 9h)" value={rem.weekly} onChange={(v) => update({ ...rem, weekly: v })} />
          {note && <Text style={styles.note}>{note}</Text>}
        </View>

        <View style={{ marginTop: 28 }}>
          <GameButton title={demo ? 'Sair do modo demonstração' : 'Sair da conta'} variant="ghost" onPress={signOut} />
        </View>
      </View>
    </ScrollView>
  );
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <PressableScale haptic onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={[styles.switch, value && { backgroundColor: colors.growth }]}>
        <View style={[styles.knob, value && { alignSelf: 'flex-end' }]} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20 },
  card: { alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.xl, padding: 20, ...shadow.card },
  editBadge: { position: 'absolute', right: 0, bottom: 4, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.growth, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepOcean, marginTop: 10 },
  sub: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.growthDark, marginTop: 2 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 6, textAlign: 'center' },
  section: { fontFamily: fonts.heading, fontSize: 18, color: colors.deepOcean, marginTop: 24, marginBottom: 10 },
  card2: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 6, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  rowLabel: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.deepOcean, flex: 1 },
  switch: { width: 52, height: 30, borderRadius: 15, backgroundColor: colors.border, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
  hours: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, padding: 12 },
});
