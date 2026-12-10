import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Field } from '@/components/Field';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { JOURNAL_KINDS } from '@/game/journal';
import type { JournalKind } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, radius } from '@/theme';

/**
 * Registro rápido no diário (F05). Texto agora; voz e organização automática pela IA
 * entram quando o mentor estiver ligado (as chaves de IA ficam só no servidor).
 */
export default function NovoRegistro() {
  const insets = useSafeAreaInsets();
  const { addJournal } = useGame();
  const [kind, setKind] = useState<JournalKind>('conquista');
  const [body, setBody] = useState('');
  const [detail, setDetail] = useState(false);
  const [context, setContext] = useState('');
  const [action, setAction] = useState('');
  const [result, setResult] = useState('');
  const [learning, setLearning] = useState('');
  const [skills, setSkills] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await addJournal({
        kind,
        body: body.trim(),
        context,
        action,
        result,
        learning,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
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
        <ScreenHeader title="Diário de carreira" subtitle="O que aconteceu de importante? Cada registro vale +20 XP (até 3 por dia)." />
        <View style={styles.body}>
          <Text style={styles.label}>Tipo de registro</Text>
          <View style={styles.chips}>
            {JOURNAL_KINDS.map((k) => (
              <Chip key={k.value} label={k.label} icon={k.icon} selected={kind === k.value} onPress={() => setKind(k.value)} />
            ))}
          </View>

          <Field
            label="Conte com suas palavras"
            placeholder="Ex.: Reduzi o tempo de uma consulta de 30 para 2 segundos ajustando os índices do banco."
            value={body}
            onChangeText={setBody}
            multiline
            hint="Escreva só o que aconteceu de verdade. Números ajudam, mas não invente métricas."
          />

          <PressableScale haptic onPress={() => setVoiceNote(true)} style={styles.voice} accessibilityLabel="Gravar por voz">
            <MaterialCommunityIcons name="microphone" size={22} color={colors.growthDark} />
            <Text style={styles.voiceText}>Gravar por voz</Text>
          </PressableScale>
          {voiceNote && (
            <Animated.Text entering={FadeIn} style={styles.voiceInfo}>
              A gravação por voz com transcrição pela IA chega junto com o Mentor. Por enquanto, use o texto (o ditado do teclado do celular também funciona).
            </Animated.Text>
          )}

          <Animated.View layout={LinearTransition}>
            <PressableScale onPress={() => setDetail((v) => !v)} style={styles.detailToggle}>
              <MaterialCommunityIcons name={detail ? 'chevron-up' : 'chevron-down'} size={20} color={colors.deepOcean} />
              <Text style={styles.detailText}>Estruturar registro (contexto, ação, resultado...)</Text>
            </PressableScale>
            {detail && (
              <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 12 }}>
                <Field label="Contexto" placeholder="Onde, quando, qual projeto?" value={context} onChangeText={setContext} />
                <Field label="O que você fez" placeholder="Sua ação" value={action} onChangeText={setAction} />
                <Field label="Resultado" placeholder="O que mudou?" value={result} onChangeText={setResult} />
                <Field label="Aprendizado" placeholder="O que você leva disso?" value={learning} onChangeText={setLearning} />
                <Field label="Competências" placeholder="Separe por vírgula: SQL, negociação..." value={skills} onChangeText={setSkills} />
              </Animated.View>
            )}
          </Animated.View>

          {error && <Text style={styles.error}>{error}</Text>}
          <View style={{ marginTop: 24 }}>
            <GameButton title="Salvar registro" disabled={body.trim().length < 10} loading={busy} onPress={save} />
          </View>
          <Text style={styles.note}>Seus registros são privados. Ficam marcados como autodeclarados até receberem evidência.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20 },
  label: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 16 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 12, backgroundColor: '#DCFCE7', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill },
  voiceText: { fontFamily: fonts.bodySemi, color: colors.growthDark },
  voiceInfo: { marginTop: 8, fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  detailToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 14 },
  detailText: { fontFamily: fonts.bodySemi, color: colors.deepOcean, fontSize: 14 },
  error: { marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.danger },
  note: { marginTop: 12, fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
