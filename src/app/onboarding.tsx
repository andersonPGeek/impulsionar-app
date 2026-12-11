import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import type { Situation } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius } from '@/theme';

const AREAS = ['Tecnologia', 'Dados', 'Produto', 'Design', 'Marketing', 'Vendas', 'Pessoas/RH', 'Finanças', 'Operações', 'Saúde', 'Educação', 'Jurídico'];
const SITUATIONS: { value: Situation; label: string; icon: string }[] = [
  { value: 'empregado', label: 'Trabalhando', icon: 'briefcase-check' },
  { value: 'transicao', label: 'Em transição de carreira', icon: 'swap-horizontal' },
  { value: 'buscando', label: 'Buscando oportunidade', icon: 'magnify' },
  { value: 'estudante', label: 'Estudante', icon: 'school' },
  { value: 'autonomo', label: 'Autônomo / empreendedor', icon: 'rocket-launch' },
];
const TOTAL = 4;

/** Onboarding essencial (F01): poucas perguntas, sem formulário extenso. Vale +100 XP e "O primeiro passo". */
export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { dashboard, completeOnboarding } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(dashboard?.profile.displayName && dashboard.profile.displayName !== 'Você' ? dashboard.profile.displayName : '');
  const [area, setArea] = useState('');
  const [otherArea, setOtherArea] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [situation, setSituation] = useState<Situation | null>(null);
  const [weekly, setWeekly] = useState(true);
  const [radar, setRadar] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withSpring((step + 1) / TOTAL, { damping: 14 });
  }, [step, progress]);
  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const finalArea = area === 'Outra' ? otherArea.trim() : area;
  const canNext = [name.trim().length >= 2, finalArea.length >= 2, Boolean(situation), true][step];

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      await completeOnboarding({ displayName: name.trim(), area: finalArea, jobTitle: jobTitle.trim(), situation: situation!, prefs: { resumo_semanal: weekly, radar } });
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.soft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <PressableScale onPress={() => (step === 0 ? router.back() : setStep(step - 1))} accessibilityLabel="Voltar" style={styles.back}>
          <MaterialCommunityIcons name={step === 0 ? 'close' : 'arrow-left'} size={24} color={colors.deepOcean} />
        </PressableScale>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
        <Text style={styles.count}>
          {step + 1}/{TOTAL}
        </Text>
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(150)}>
          {step === 0 && (
            <>
              <StepIcon name="hand-wave" />
              <Text style={styles.q}>Como você quer ser chamado(a)?</Text>
              <Text style={styles.sub}>É o nome que aparece no app e nos seus certificados.</Text>
              <Field icon="account" placeholder="Seu nome" value={name} onChangeText={setName} autoFocus autoCapitalize="words" />
            </>
          )}
          {step === 1 && (
            <>
              <StepIcon name="compass" />
              <Text style={styles.q}>Em que área você atua ou quer atuar?</Text>
              <View style={styles.chips}>
                {[...AREAS, 'Outra'].map((a) => (
                  <Chip key={a} label={a} selected={area === a} onPress={() => setArea(a)} />
                ))}
              </View>
              {area === 'Outra' && <Field placeholder="Qual área?" value={otherArea} onChangeText={setOtherArea} />}
              <View style={{ height: 16 }} />
              <Field label="Cargo atual (opcional)" icon="badge-account-outline" placeholder="Ex.: Analista de dados" value={jobTitle} onChangeText={setJobTitle} />
            </>
          )}
          {step === 2 && (
            <>
              <StepIcon name="map-marker-radius" />
              <Text style={styles.q}>Qual é o seu momento hoje?</Text>
              <Text style={styles.sub}>Você não precisa de um empregador para usar o app.</Text>
              <View style={{ gap: 10 }}>
                {SITUATIONS.map((s) => (
                  <PressableScale key={s.value} haptic onPress={() => setSituation(s.value)} style={[styles.option, situation === s.value && styles.optionOn]}>
                    <MaterialCommunityIcons name={s.icon as never} size={24} color={situation === s.value ? colors.white : colors.deepOcean} />
                    <Text style={[styles.optionText, situation === s.value && { color: colors.white }]}>{s.label}</Text>
                  </PressableScale>
                ))}
              </View>
            </>
          )}
          {step === 3 && (
            <>
              <StepIcon name="bell-ring" />
              <Text style={styles.q}>Como prefere acompanhar sua evolução?</Text>
              <Text style={styles.sub}>Você pode mudar isso quando quiser.</Text>
              <Toggle label="Resumo semanal da minha carreira" value={weekly} onChange={setWeekly} />
              <Toggle label="Novidades do Radar da minha área" value={radar} onChange={setRadar} />
              <View style={styles.reward}>
                <MaterialCommunityIcons name="medal" size={30} color={colors.goldDark} />
                <Text style={styles.rewardText}>Ao concluir você ganha +100 XP e a medalha “O primeiro passo”.</Text>
              </View>
              {error && <Text style={styles.error}>{error}</Text>}
            </>
          )}
        </Animated.View>

        <View style={{ marginTop: 28 }}>
          {step < TOTAL - 1 ? (
            <GameButton title="Continuar" disabled={!canNext} onPress={() => setStep(step + 1)} />
          ) : (
            <GameButton title="Concluir e ganhar XP" variant="gold" loading={busy} onPress={finish} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <PressableScale haptic onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.switch, value && { backgroundColor: colors.growth }]}>
        <View style={[styles.knob, value && { alignSelf: 'flex-end' }]} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  track: { flex: 1, height: 14, borderRadius: 7, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7, backgroundColor: colors.growth },
  count: { fontFamily: fonts.headingBold, color: colors.muted, fontSize: 13 },
  body: { padding: 24 },
  stepIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  q: { fontFamily: fonts.heading, fontSize: 24, color: colors.deepOcean, marginBottom: 6 },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginBottom: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 12 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.border },
  optionOn: { backgroundColor: colors.deepOcean, borderColor: colors.deepOcean },
  optionText: { fontFamily: fonts.headingSemi, fontSize: 15, color: colors.deepOcean },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, padding: 16, borderRadius: radius.lg, marginBottom: 10 },
  toggleLabel: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.deepOcean, flex: 1, marginRight: 12 },
  switch: { width: 52, height: 30, borderRadius: 15, backgroundColor: colors.border, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FEF3C7', padding: 14, borderRadius: radius.lg, marginTop: 10 },
  rewardText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 14, color: '#92400E' },
  error: { marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.danger },
});

function StepIcon({ name }: { name: string }) {
  return (
    <View style={styles.stepIcon}>
      <MaterialCommunityIcons name={name as never} size={34} color={colors.growthDark} />
    </View>
  );
}
