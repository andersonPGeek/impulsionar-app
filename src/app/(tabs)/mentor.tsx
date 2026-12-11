import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingParticles } from '@/components/FloatingParticles';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import type { MentorConversation, MentorGoal, MentorMessage } from '@/lib/backend';
import { useGame } from '@/lib/game';
import { colors, fonts, nightGradient, radius, shadow } from '@/theme';

const MAX = 2000;

/** Aba Mentor IA: conversa de carreira com base no objetivo, nas competências e nos registros. */
export default function Mentor() {
  const insets = useSafeAreaInsets();
  const { backend, dashboard: d, addMilestone, reload } = useGame();
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<MentorConversation[] | null>(null);
  const [created, setCreated] = useState<Set<string>>(new Set());
  const scroll = useRef<ScrollViewInstance>(null);

  const role = d?.goal?.targetRole || d?.goal?.title;
  const comp = d?.competency;

  const starters = role
    ? [
        `O que falta para eu chegar a ${role}?`,
        comp?.hasProfile ? 'Qual competência do meu gap devo priorizar agora?' : 'Quais competências o meu cargo-meta exige?',
        'Me ajude a montar um plano para os próximos 30 dias',
        'Como me preparar para uma entrevista para esse cargo?',
      ]
    : ['Como escolho um bom objetivo de carreira?', 'Por onde começo no app?', 'Como descubro meus pontos fortes?'];

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages, sending]);

  const send = useCallback(
    async (raw: string) => {
      const msg = raw.trim();
      if (!msg || sending) return;
      setError(null);
      setSending(true);
      const temp: MentorMessage = { id: `tmp-${Date.now()}`, role: 'user', content: msg, metas: [], perguntas: [], createdAt: new Date().toISOString() };
      setMessages((m) => [...m, temp]);
      setText('');
      try {
        const res = await backend.sendMentor(convId, msg);
        setConvId(res.conversationId);
        setMessages((m) => [...m.filter((x) => x.id !== temp.id), ...res.messages]);
        reload().catch(() => {});
      } catch (e) {
        setMessages((m) => m.filter((x) => x.id !== temp.id));
        setText(msg);
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setSending(false);
      }
    },
    [backend, convId, reload, sending],
  );

  const newConversation = () => {
    setConvId(null);
    setMessages([]);
    setError(null);
    setText('');
  };

  const openHistory = async () => {
    setHistory([]);
    try {
      setHistory(await backend.listMentorConversations());
    } catch (e) {
      setHistory(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const openConversation = async (c: MentorConversation) => {
    setHistory(null);
    setError(null);
    try {
      setMessages(await backend.listMentorMessages(c.id));
      setConvId(c.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const removeConversation = async (c: MentorConversation) => {
    await backend.deleteMentorConversation(c.id);
    setHistory((h) => (h ?? []).filter((x) => x.id !== c.id));
    if (c.id === convId) newConversation();
  };

  const createGoal = async (key: string, g: MentorGoal) => {
    try {
      await addMilestone({ title: g.titulo.slice(0, 120), criterion: g.criterio.slice(0, 300) });
      setCreated((s) => new Set(s).add(key));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const last = messages[messages.length - 1];
  const followUps = !sending && last?.role === 'assistant' ? last.perguntas : [];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.soft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <LinearGradient colors={nightGradient} style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <FloatingParticles count={6} height={150} />
        <View style={styles.heroRow}>
          <View style={styles.bot}>
            <MaterialCommunityIcons name="robot-happy" size={28} color={colors.deepOcean} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Mentor IA</Text>
            <Text style={styles.heroSub} numberOfLines={1}>
              {role ? `Rumo a ${role}` : 'Seu mentor de carreira'}
            </Text>
          </View>
          <PressableScale onPress={openHistory} accessibilityLabel="Conversas anteriores" style={styles.heroBtn}>
            <MaterialCommunityIcons name="history" size={22} color={colors.white} />
          </PressableScale>
          <PressableScale onPress={newConversation} accessibilityLabel="Nova conversa" style={styles.heroBtn}>
            <MaterialCommunityIcons name="message-plus" size={22} color={colors.white} />
          </PressableScale>
        </View>
      </LinearGradient>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {messages.length === 0 && (
          <Animated.View entering={FadeIn.duration(250)} style={styles.welcome}>
            <Text style={styles.welcomeTitle}>Oi{d?.profile.displayName ? `, ${d.profile.displayName.split(' ')[0]}` : ''}! Sobre o que vamos conversar?</Text>
            <Text style={styles.welcomeText}>
              Eu conheço seu objetivo, as competências do cargo-meta e o que você já registrou no app. Pergunte o que quiser sobre sua carreira.
            </Text>
            {!role && (
              <PressableScale onPress={() => router.push('/objetivo')} accessibilityLabel="Definir objetivo" style={styles.goalHint}>
                <MaterialCommunityIcons name="flag-variant" size={18} color={colors.goldDark} />
                <Text style={styles.goalHintText}>Defina seu objetivo para conselhos sob medida</Text>
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.goldDark} />
              </PressableScale>
            )}
            <View style={{ gap: 8, marginTop: 6 }}>
              {starters.map((s) => (
                <PressableScale key={s} haptic onPress={() => send(s)} accessibilityLabel={s} style={styles.starter}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={colors.growthDark} />
                  <Text style={styles.starterText}>{s}</Text>
                </PressableScale>
              ))}
            </View>
            <Text style={styles.privacy}>
              Sua Árvore da Vida e seus check-ins de bem-estar não são enviados ao Mentor. Conversar não vale XP: o que conta são as evidências que você registra.
            </Text>
          </Animated.View>
        )}

        {messages.map((m) => (
          <Animated.View key={m.id} entering={FadeInUp.duration(220)} style={[styles.bubbleRow, m.role === 'user' && { justifyContent: 'flex-end' }]}>
            {m.role === 'assistant' && (
              <View style={styles.avatar}>
                <MaterialCommunityIcons name="robot-happy" size={18} color={colors.deepOcean} />
              </View>
            )}
            <View style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.botBubble]}>
              <RichText text={m.content} color={m.role === 'user' ? colors.white : colors.textSoft} />
              {m.metas.map((g, i) => {
                const key = `${m.id}:${i}`;
                const done = created.has(key);
                return (
                  <View key={key} style={styles.goal}>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <MaterialCommunityIcons name="flag-checkered" size={16} color={colors.growthDark} />
                      <Text style={styles.goalTitle}>{g.titulo}</Text>
                    </View>
                    <Text style={styles.goalCrit}>Critério: {g.criterio}</Text>
                    <PressableScale
                      haptic={!done}
                      disabled={done}
                      onPress={() => createGoal(key, g)}
                      accessibilityLabel={done ? 'Meta criada' : `Criar meta ${g.titulo}`}
                      style={[styles.goalBtn, done && { backgroundColor: '#DCFCE7' }]}
                    >
                      <MaterialCommunityIcons name={done ? 'check' : 'plus'} size={16} color={done ? colors.growthDark : colors.white} />
                      <Text style={[styles.goalBtnText, done && { color: colors.growthDark }]}>{done ? 'Meta criada no seu plano' : 'Criar meta'}</Text>
                    </PressableScale>
                    {done && (
                      <Pressable onPress={() => router.push('/metas' as Href)} accessibilityRole="link">
                        <Text style={styles.link}>Ver no plano de evolução</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          </Animated.View>
        ))}

        {sending && (
          <View style={styles.bubbleRow}>
            <View style={styles.avatar}>
              <MaterialCommunityIcons name="robot-happy" size={18} color={colors.deepOcean} />
            </View>
            <View style={[styles.bubble, styles.botBubble, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
              <ActivityIndicator color={colors.growth} size="small" />
              <Text style={styles.thinking}>Pensando no seu caso…</Text>
            </View>
          </View>
        )}

        {followUps.length > 0 && (
          <View style={styles.follow}>
            {followUps.map((q) => (
              <PressableScale key={q} onPress={() => send(q)} accessibilityLabel={q} style={styles.followChip}>
                <Text style={styles.followText}>{q}</Text>
              </PressableScale>
            ))}
          </View>
        )}
        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      <View style={styles.composer}>
        <TextInput
          value={text}
          onChangeText={(v) => setText(v.slice(0, MAX))}
          placeholder="Pergunte ao seu mentor…"
          placeholderTextColor={colors.muted}
          multiline
          style={styles.input}
          accessibilityLabel="Mensagem para o Mentor"
          editable={!sending}
        />
        <PressableScale haptic onPress={() => send(text)} disabled={!text.trim() || sending} accessibilityLabel="Enviar" style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}>
          <MaterialCommunityIcons name="send" size={20} color={colors.white} />
        </PressableScale>
      </View>

      {history && (
        <Sheet title="Conversas anteriores" onClose={() => setHistory(null)}>
          {history.length === 0 && <Text style={styles.empty}>Nenhuma conversa ainda.</Text>}
          {history.map((c) => (
            <View key={c.id} style={styles.histRow}>
              <Pressable onPress={() => openConversation(c)} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={`Abrir ${c.title}`}>
                <Text style={styles.histTitle} numberOfLines={1}>
                  {c.title}
                </Text>
                <Text style={styles.histDate}>{new Date(c.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</Text>
              </Pressable>
              <Pressable onPress={() => removeConversation(c)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Apagar ${c.title}`}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.muted} />
              </Pressable>
            </View>
          ))}
        </Sheet>
      )}
    </KeyboardAvoidingView>
  );
}

/** Markdown simples: **negrito** e listas com "- ". */
function RichText({ text, color }: { text: string; color: string }) {
  const lines = text.split('\n');
  return (
    <View style={{ gap: 4 }}>
      {lines.map((line, i) => {
        if (!line.trim()) return <View key={i} style={{ height: 2 }} />;
        const bullet = /^\s*[-•*]\s+/.test(line);
        const body = bullet ? line.replace(/^\s*[-•*]\s+/, '') : line;
        const parts = body.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
        const inner = parts.map((p, j) =>
          p.startsWith('**') && p.endsWith('**') ? (
            <Text key={j} style={{ fontFamily: fonts.bodySemi }}>
              {p.slice(2, -2)}
            </Text>
          ) : (
            p
          ),
        );
        return bullet ? (
          <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
            <Text style={[styles.msg, { color }]}>•</Text>
            <Text style={[styles.msg, { color, flex: 1 }]}>{inner}</Text>
          </View>
        ) : (
          <Text key={i} style={[styles.msg, { color }]}>
            {inner}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bot: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.growthLight, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.white },
  heroSub: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  heroBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 12, paddingBottom: 24 },
  welcome: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 18, gap: 8, ...shadow.card },
  welcomeTitle: { fontFamily: fonts.headingBold, fontSize: 18, color: colors.deepOcean },
  welcomeText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSoft, lineHeight: 20 },
  goalHint: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF3C7', borderRadius: radius.lg, padding: 10 },
  goalHintText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 13, color: colors.goldDark },
  starter: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 12 },
  starterText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.deepOcean },
  privacy: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 6, lineHeight: 17 },
  bubbleRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '84%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  userBubble: { backgroundColor: colors.deepOcean, borderBottomRightRadius: 4 },
  botBubble: { backgroundColor: colors.white, borderBottomLeftRadius: 4, ...shadow.card, shadowOpacity: 0.06, elevation: 2 },
  msg: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  thinking: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  goal: { backgroundColor: '#F0FDF4', borderRadius: radius.lg, padding: 10, gap: 6, borderWidth: 1, borderColor: '#BBF7D0' },
  goalTitle: { flex: 1, fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean },
  goalCrit: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft },
  goalBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.growthDark, borderRadius: radius.pill, paddingVertical: 8 },
  goalBtnText: { fontFamily: fonts.headingSemi, fontSize: 13, color: colors.white },
  link: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOceanLight, textAlign: 'center' },
  follow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 38 },
  followChip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.growth, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 7 },
  followText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.growthDark },
  error: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.danger, textAlign: 'center' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 44, borderRadius: 22, backgroundColor: colors.soft, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: fonts.body, fontSize: 15, color: colors.deepOcean },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.growthDark, alignItems: 'center', justifyContent: 'center' },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  histTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.deepOcean },
  histDate: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
