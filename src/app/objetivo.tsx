import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { Horizon } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts } from '@/theme';

const HORIZONS: { value: Horizon; label: string }[] = [
  { value: '6_meses', label: '6 meses' },
  { value: '1_ano', label: '1 ano' },
  { value: '2_anos', label: '2 anos' },
  { value: '5_anos', label: '5 anos' },
];
const IDEIAS = ['Ser promovido(a)', 'Mudar de área', 'Conseguir meu primeiro emprego', 'Liderar um time', 'Virar especialista'];

/** Definir/editar objetivo de carreira. O primeiro vale +50 XP e "Norte definido". */
export default function Objetivo() {
  const insets = useSafeAreaInsets();
  const { dashboard, setGoal } = useGame();
  const g = dashboard?.goal;
  const [title, setTitle] = useState(g?.title ?? '');
  const [targetRole, setTargetRole] = useState(g?.targetRole ?? '');
  const [horizon, setHorizon] = useState<Horizon>(g?.horizon ?? '1_ano');
  const [motivation, setMotivation] = useState(g?.motivation ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await setGoal({ title: title.trim(), targetRole: targetRole.trim(), horizon, motivation: motivation.trim() });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.soft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <ScreenHeader title={g ? 'Meu objetivo' : 'Defina seu norte'} subtitle={g ? 'Ajuste seu objetivo quando quiser.' : 'Aonde você quer chegar? Vale +50 XP.'} />
        <Animated.View entering={FadeInDown.duration(260)} style={styles.body}>
          <Field label="Meu objetivo de carreira" icon="flag-variant" placeholder="Ex.: Ser promovido(a) a coordenador(a)" value={title} onChangeText={setTitle} />
          <View style={styles.chips}>
            {IDEIAS.map((i) => (
              <Chip key={i} label={i} selected={title === i} onPress={() => setTitle(i)} />
            ))}
          </View>
          <Field label="Cargo ou função que quero alcançar (opcional)" icon="badge-account-outline" placeholder="Ex.: Tech Lead" value={targetRole} onChangeText={setTargetRole} />
          <Text style={styles.label}>Em quanto tempo?</Text>
          <View style={styles.chips}>
            {HORIZONS.map((h) => (
              <Chip key={h.value} label={h.label} selected={horizon === h.value} onPress={() => setHorizon(h.value)} />
            ))}
          </View>
          <Field label="Por que isso é importante para você? (opcional)" placeholder="Sua motivação ajuda o mentor a te orientar melhor" value={motivation} onChangeText={setMotivation} multiline />
          {error && <Text style={styles.error}>{error}</Text>}
          <View style={{ marginTop: 24 }}>
            <GameButton title={g ? 'Salvar objetivo' : 'Definir meu norte'} variant={g ? 'growth' : 'gold'} disabled={title.trim().length < 3} loading={busy} onPress={save} />
          </View>
          {g && <Text style={styles.note}>Trocar de objetivo não gera XP de novo, e seu objetivo anterior fica arquivado.</Text>}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  label: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean, marginTop: 12 },
  error: { marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.danger },
  note: { marginTop: 12, fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
