import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/Chip';
import { GameButton } from '@/components/GameButton';
import { PressableScale } from '@/components/PressableScale';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ARCHETYPES, archetypeById, formatAvatar, parseAvatar, QUIZ, quizResult, SKIN_TONES, type ArchetypeId } from '@/game/avatars';
import { useGame } from '@/lib/game';
import { colors, fonts, radius, shadow } from '@/theme';

/** Escolha do avatar: quiz de personalidade sugere um arquétipo, e a pessoa pode trocar à vontade. */
export default function AvatarScreen() {
  const insets = useSafeAreaInsets();
  const { dashboard, setAvatar } = useGame();
  const current = parseAvatar(dashboard?.profile.avatar);
  const [archetype, setArchetype] = useState<ArchetypeId>(current?.archetype ?? 'explorador');
  const [tone, setTone] = useState(current?.tone ?? 0);
  const [quizStep, setQuizStep] = useState<number | null>(current ? null : 0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [suggested, setSuggested] = useState<ArchetypeId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const a = archetypeById(archetype);

  const answer = (i: number) => {
    const next = [...answers, i];
    setAnswers(next);
    if (next.length >= QUIZ.length) {
      const r = quizResult(next);
      setSuggested(r);
      setArchetype(r);
      setQuizStep(null);
    } else {
      setQuizStep(next.length);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await setAvatar(formatAvatar(archetype, tone));
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.soft }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <ScreenHeader title="Meu avatar" subtitle="Um personagem que combina com o seu jeito de trabalhar." />

      {quizStep !== null ? (
        <Animated.View key={quizStep} entering={FadeIn.duration(260)} style={styles.body}>
          <Text style={styles.step}>
            Pergunta {quizStep + 1} de {QUIZ.length}
          </Text>
          <Text style={styles.q}>{QUIZ[quizStep].q}</Text>
          <View style={{ gap: 10, marginTop: 12 }}>
            {QUIZ[quizStep].options.map((o, i) => (
              <PressableScale key={o.label} haptic onPress={() => answer(i)} style={styles.option}>
                <Text style={styles.optionText}>{o.label}</Text>
              </PressableScale>
            ))}
          </View>
          <Text style={styles.skip} onPress={() => setQuizStep(null)}>
            Pular e escolher direto
          </Text>
        </Animated.View>
      ) : (
        <View style={styles.body}>
          <Animated.View key={`${archetype}-${tone}`} entering={FadeIn.duration(260)} style={styles.preview}>
            <Avatar archetype={archetype} tone={tone} size={150} animated />
            {suggested === archetype && (
              <Animated.View entering={FadeIn} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MaterialCommunityIcons name="star-four-points" size={14} color={colors.goldDark} />
                <Text style={styles.match}>Combina com você</Text>
              </Animated.View>
            )}
            <Text style={styles.name}>{a.name}</Text>
            <Text style={styles.tagline}>{a.tagline}</Text>
            <View style={styles.traits}>
              {a.traits.map((t) => (
                <Text key={t} style={styles.trait}>
                  {t}
                </Text>
              ))}
            </View>
          </Animated.View>

          <Text style={styles.label}>Tom de pele</Text>
          <View style={styles.tones}>
            {SKIN_TONES.map((c, i) => (
              <PressableScale key={c} haptic onPress={() => setTone(i)} accessibilityLabel={`Tom ${i + 1}`} style={[styles.tone, { backgroundColor: c }, tone === i && styles.toneOn]}>
                <View />
              </PressableScale>
            ))}
          </View>

          <Text style={styles.label}>Todos os personagens</Text>
          <View style={styles.grid}>
            {ARCHETYPES.map((x, i) => (
              <Animated.View key={x.id} entering={FadeIn.delay(15 * i).duration(200)} style={styles.cell}>
                <PressableScale haptic onPress={() => setArchetype(x.id)} style={[styles.card, archetype === x.id && styles.cardOn]}>
                  <Avatar archetype={x.id} tone={tone} size={64} />
                  <Text style={styles.cardName} numberOfLines={1}>
                    {x.name}
                  </Text>
                </PressableScale>
              </Animated.View>
            ))}
          </View>

          <View style={styles.chipsRow}>
            <Chip
              label="Refazer o quiz"
              icon="refresh"
              onPress={() => {
                setAnswers([]);
                setQuizStep(0);
              }}
            />
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          <View style={{ marginTop: 16 }}>
            <GameButton title="Usar este avatar" loading={busy} onPress={save} />
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20 },
  step: { fontFamily: fonts.bodySemi, color: colors.muted, fontSize: 13 },
  q: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepOcean, marginTop: 6 },
  option: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, borderWidth: 2, borderColor: colors.border },
  optionText: { fontFamily: fonts.headingSemi, fontSize: 15, color: colors.deepOcean },
  skip: { marginTop: 18, textAlign: 'center', fontFamily: fonts.bodySemi, color: colors.muted, padding: 8 },
  preview: { alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.xl, padding: 20, ...shadow.card },
  match: { marginTop: 10, fontFamily: fonts.headingBold, color: colors.goldDark, fontSize: 13 },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepOcean, marginTop: 8 },
  tagline: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 4 },
  traits: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, justifyContent: 'center' },
  trait: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.deepOcean, backgroundColor: colors.soft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  label: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean, marginTop: 20, marginBottom: 10 },
  tones: { flexDirection: 'row', gap: 14 },
  tone: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: colors.white, ...shadow.card },
  toneOn: { borderColor: colors.growth, transform: [{ scale: 1.1 }] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '25%', padding: 5 },
  card: { alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, paddingVertical: 10, borderWidth: 2, borderColor: 'transparent' },
  cardOn: { borderColor: colors.growth },
  cardName: { fontFamily: fonts.bodySemi, fontSize: 10, color: colors.deepOcean, marginTop: 6 },
  chipsRow: { flexDirection: 'row', marginTop: 16 },
  error: { marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.danger },
});
