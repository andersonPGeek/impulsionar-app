import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { PressableScale } from "@/components/PressableScale";
import { ScreenHeader } from "@/components/ScreenHeader";
import type { RadarActionType, RadarItem } from "@/lib/backend";
import { useGame } from "@/lib/game";
import { colors, fonts, radius, shadow } from "@/theme";

/** Tempo mínimo entre abrir a matéria e confirmar a leitura (o servidor confere o mesmo). */
const MIN_SECONDS = 20;

/** Leitura de uma notícia do Radar: resumo, por que importa, fonte original e confirmação de leitura. */
export default function RadarReader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { backend, radarAction } = useGame();
  const [item, setItem] = useState<RadarItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<RadarActionType | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const all = await backend.listRadar();
      const found = all.find((x) => x.id === id) ?? null;
      setItem(found);
      if (!found) setError("Notícia não encontrada.");
      // Itens de exemplo não têm link: o próprio resumo conta como a matéria.
      if (found && !found.url && !found.opened) {
        await backend.radarOpen(found.id);
        setOpenedAt(Date.now());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [backend, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Contagem regressiva só enquanto falta tempo para liberar a confirmação.
  const waiting = openedAt !== null && now - openedAt < MIN_SECONDS * 1000;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [waiting]);

  const openSource = async () => {
    if (!item?.url) return;
    setNotice(null);
    try {
      await backend.radarOpen(item.id);
    } catch {
      // segue abrindo a fonte; a confirmação vai avisar se não registrou
    }
    if (openedAt === null && !item.opened) {
      setOpenedAt(Date.now());
      setNow(Date.now());
    }
    await WebBrowser.openBrowserAsync(item.url);
  };

  const act = async (a: RadarActionType) => {
    if (!item) return;
    setBusy(a);
    setNotice(null);
    try {
      const res = await radarAction(item.id, a);
      if (a === "ler")
        setNotice(
          res.xp > 0
            ? `Leitura confirmada! +${res.xp} XP`
            : "Leitura confirmada! (limite diário de XP de leitura atingido)",
        );
      if (a === "descartar") {
        router.back();
        return;
      }
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  if (!item) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.soft }}>
        <ScreenHeader title="Radar" />
        {error ? (
          <Text style={styles.empty}>{error}</Text>
        ) : (
          <ActivityIndicator color={colors.growth} style={{ marginTop: 32 }} />
        )}
      </View>
    );
  }

  const opened = item.opened || openedAt !== null;
  const remaining =
    openedAt === null
      ? 0
      : Math.max(0, MIN_SECONDS - Math.floor((now - openedAt) / 1000));
  const canConfirm = opened && remaining === 0 && !item.read;
  const date = new Date(item.publishedAt).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.soft }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ScreenHeader
          title="Leitura do Radar"
          subtitle={`${item.sourceName} · ${date}`}
          right={
            <PressableScale
              haptic
              onPress={() => act(item.saved ? "remover_salvo" : "salvar")}
              disabled={busy !== null}
              accessibilityLabel={
                item.saved ? "Remover dos salvos" : "Salvar para ler depois"
              }
              style={styles.saveBtn}
            >
              <MaterialCommunityIcons
                name={item.saved ? "bookmark" : "bookmark-outline"}
                size={22}
                color={colors.white}
              />
            </PressableScale>
          }
        />
        <Animated.View entering={FadeIn.duration(250)} style={styles.body}>
          {item.example && (
            <Text style={styles.example}>
              Conteúdo de exemplo (modo demonstração)
            </Text>
          )}
          <Text style={styles.title}>{item.title}</Text>
          {(item.topics ?? []).length > 0 && (
            <View style={styles.topics}>
              {item.topics!.map((t) => (
                <Text key={t} style={styles.topic}>
                  #{t}
                </Text>
              ))}
            </View>
          )}
          <Text style={styles.label}>Resumo</Text>
          <Text style={styles.summary}>{item.summary}</Text>

          {item.whyItMatters && (
            <View style={styles.why}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MaterialCommunityIcons name="lightbulb-on-outline" size={16} color={colors.goldDark} />
                <Text style={[styles.whyTitle, { flex: 1 }]}>Por que isso importa para sua carreira</Text>
              </View>
              <Text style={styles.whyText}>{item.whyItMatters}</Text>
            </View>
          )}

          {item.url && (
            <GameButton
              title={
                opened ? "Abrir a matéria de novo" : "Ler a matéria completa"
              }
              variant={opened ? "ghost" : "primary"}
              icon={
                <MaterialCommunityIcons
                  name="open-in-new"
                  size={18}
                  color={opened ? colors.deepOcean : colors.white}
                />
              }
              onPress={openSource}
            />
          )}
          <Text style={styles.sourceNote}>
            Conteúdo completo no site de {item.sourceName}. O Radar mostra só o
            resumo e o link.
          </Text>

          {/* Confirmação de leitura: precisa ter aberto a fonte e esperado um pouco */}
          <View style={styles.confirmBox}>
            {item.read ? (
              <View style={styles.doneRow}>
                <MaterialCommunityIcons
                  name="check-decagram"
                  size={26}
                  color={colors.growthDark}
                />
                <Text style={styles.doneText}>Leitura confirmada</Text>
              </View>
            ) : (
              <>
                <Text style={styles.confirmTitle}>Leu e foi útil?</Text>
                <Text style={styles.confirmText}>
                  {!opened
                    ? "Abra a matéria completa para liberar a confirmação."
                    : remaining > 0
                      ? `Boa leitura! A confirmação libera em ${remaining}s.`
                      : "Confirme para ganhar XP e avançar nas medalhas de leitura."}
                </Text>
                <GameButton
                  title="Li e foi relevante · +5 XP"
                  disabled={!canConfirm}
                  loading={busy === "ler"}
                  onPress={() => act("ler")}
                />
              </>
            )}
          </View>

          <Text style={styles.label}>
            Essa notícia foi relevante para você?
          </Text>
          <View style={styles.feedback}>
            <Feedback
              icon="thumb-up-outline"
              label="Relevante"
              active={item.relevance === 1}
              onPress={() => act("relevante")}
            />
            <Feedback
              icon="thumb-down-outline"
              label="Pouco relevante"
              active={item.relevance === -1}
              onPress={() => act("pouco_relevante")}
            />
          </View>

          {notice && <Text style={styles.notice}>{notice}</Text>}

          {!item.read && (
            <PressableScale
              onPress={() => act("descartar")}
              accessibilityLabel="Descartar notícia"
              style={styles.discard}
            >
              <MaterialCommunityIcons
                name="eye-off-outline"
                size={18}
                color={colors.muted}
              />
              <Text style={styles.discardText}>
                Não me interessa, descartar
              </Text>
            </PressableScale>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Feedback({
  icon,
  label,
  active,
  onPress,
}: {
  icon: string;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      <PressableScale
        haptic
        onPress={onPress}
        accessibilityLabel={label}
        style={[styles.fbBtn, active && styles.fbActive]}
      >
        <MaterialCommunityIcons
          name={icon.replace("-outline", active ? "" : "-outline") as never}
          size={18}
          color={active ? colors.white : colors.deepOcean}
        />
        <Text
          style={[styles.fbText, active && { color: colors.white }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  saveBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    textAlign: "center",
    color: colors.muted,
    fontFamily: fonts.body,
    padding: 32,
  },
  example: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.purple },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.deepOcean,
    lineHeight: 28,
  },
  topics: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  topic: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.purple },
  label: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
  },
  summary: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.textSoft,
    lineHeight: 23,
  },
  why: {
    backgroundColor: "#F0FDF4",
    borderRadius: radius.md,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.growth,
  },
  whyTitle: {
    fontFamily: fonts.headingSemi,
    fontSize: 14,
    color: colors.growthDark,
  },
  whyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textSoft,
    marginTop: 4,
    lineHeight: 21,
  },
  sourceNote: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    textAlign: "center",
  },
  confirmBox: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    gap: 8,
    marginTop: 4,
    ...shadow.card,
  },
  confirmTitle: {
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.deepOcean,
  },
  confirmText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginBottom: 4,
  },
  doneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
  },
  doneText: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.growthDark,
  },
  feedback: { flexDirection: "row", gap: 10 },
  fbBtn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  fbActive: {
    backgroundColor: colors.deepOcean,
    borderColor: colors.deepOcean,
  },
  fbText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.deepOcean },
  notice: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.deepOcean,
    textAlign: "center",
  },
  discard: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  discardText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.muted,
  },
});
