import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { captureRef } from "react-native-view-shot";

import type { Achievement } from "@/game/catalog";
import { parseAvatar } from "@/game/avatars";
import { colors, fonts, goldGradient } from "@/theme";
import { Avatar } from "./Avatar";

const symbol = require("../../assets/logo-symbol.png");

type Props = {
  achievement: Achievement | null;
  unlockedAt?: string;
  verificationCode?: string | null;
  ownerName: string;
  avatar?: string | null;
  onClose: () => void;
};

/** Arte da conquista (card 4:5 para redes sociais) com baixar e compartilhar. */
export function AchievementShare({
  achievement,
  unlockedAt,
  verificationCode,
  ownerName,
  avatar,
  onClose,
}: Props) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState<"baixar" | "compartilhar" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!achievement) return null;
  const av = parseAvatar(avatar);
  const date = unlockedAt
    ? new Date(unlockedAt).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "";

  const capture = () =>
    captureRef(ref as never, {
      format: "png",
      quality: 1,
      width: 1080,
      height: 1350,
      result: "tmpfile",
    });

  const share = async () => {
    setBusy("compartilhar");
    setMsg(null);
    try {
      if (Platform.OS === "web" || !(await Sharing.isAvailableAsync())) {
        setMsg("Compartilhar está disponível no app do celular.");
        return;
      }
      const uri = await capture();
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: `Conquista: ${achievement.name}`,
        UTI: "public.png",
      });
    } catch (e) {
      setMsg(
        `Não foi possível compartilhar: ${e instanceof Error ? e.message : String(e)}`,
      );
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    setBusy("baixar");
    setMsg(null);
    try {
      if (Platform.OS === "web") {
        setMsg("Baixar está disponível no app do celular.");
        return;
      }
      const uri = await capture();
      try {
        const perm = await MediaLibrary.requestPermissionsAsync(true);
        if (!perm.granted) throw new Error("sem permissão");
        await MediaLibrary.Asset.create(uri);
        setMsg("Imagem salva na galeria ✅");
      } catch {
        // Sem acesso à galeria (ex.: Expo Go no Android): abre o menu do sistema para salvar.
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Salvar imagem",
        });
      }
    } catch (e) {
      setMsg(
        `Não foi possível baixar: ${e instanceof Error ? e.message : String(e)}`,
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View entering={FadeIn.duration(200)} style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Fechar"
        />
        <Animated.View
          entering={FadeIn.duration(260)}
          style={{ alignItems: "center" }}
        >
          {/* A arte que vira imagem: certificado sóbrio com elementos de jogo (medalha, selo, código) */}
          <View ref={ref} collapsable={false} style={styles.art}>
            <LinearGradient
              colors={["#0B2B4C", "#0D3B68", "#0F4A5C"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.frame} pointerEvents="none" />
            {CORNERS.map((c) => (
              <View
                key={c}
                style={[styles.corner, cornerPos[c]]}
                pointerEvents="none"
              />
            ))}

            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image
                  source={symbol}
                  style={{ width: 22, height: 22 }}
                  contentFit="contain"
                />
                <Text style={styles.brand}>
                  Impulsion<Text style={{ color: colors.growth }}>AR</Text>
                </Text>
              </View>
              <Text style={styles.tag}>CARREIRA</Text>
            </View>

            <View style={styles.center}>
              <Text style={styles.kicker}>CERTIFICADO DE CONQUISTA</Text>
              <View style={styles.medalRing}>
                <LinearGradient colors={goldGradient} style={styles.medal}>
                  <MaterialCommunityIcons
                    name={achievement.icon as never}
                    size={40}
                    color={colors.deepOcean}
                  />
                </LinearGradient>
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {achievement.name}
              </Text>
              <Text style={styles.criterion} numberOfLines={2}>
                {achievement.criterion}
              </Text>
              <View style={styles.catPill}>
                <MaterialCommunityIcons
                  name="shield-star-outline"
                  size={12}
                  color={colors.gold}
                />
                <Text style={styles.catText} numberOfLines={1}>
                  {achievement.category}
                </Text>
              </View>
            </View>

            <View style={styles.bottom}>
              <View style={styles.divider} />
              <View style={styles.ownerRow}>
                <Avatar archetype={av?.archetype} tone={av?.tone} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>CONCEDIDO A</Text>
                  <Text
                    style={styles.ownerName}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {ownerName}
                  </Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.code} numberOfLines={1}>
                  {date}
                </Text>
                {verificationCode ? (
                  <Text style={styles.code} numberOfLines={1}>
                    #{verificationCode.slice(0, 8).toUpperCase()}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            <ActionButton
              icon="download"
              label="Baixar"
              ghost
              loading={busy === "baixar"}
              onPress={download}
            />
            <ActionButton
              icon="share-variant"
              label="Compartilhar"
              loading={busy === "compartilhar"}
              onPress={share}
            />
          </View>
          {msg && <Text style={styles.msg}>{msg}</Text>}
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            style={styles.closeBtn}
          >
            <Text style={styles.close}>Fechar</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function ActionButton({
  icon,
  label,
  ghost,
  loading,
  onPress,
}: {
  icon: string;
  label: string;
  ghost?: boolean;
  loading?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        if (loading) return;
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.btn,
        ghost ? styles.btnGhost : styles.btnSolid,
        pressed && { opacity: 0.85 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <>
          <MaterialCommunityIcons
            name={icon as never}
            size={18}
            color={colors.white}
          />
          <Text style={styles.btnText} numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const CORNERS = ["tl", "tr", "bl", "br"] as const;
const W = 300;
const cornerPos = {
  tl: {
    top: 8,
    left: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 10,
  },
  tr: {
    top: 8,
    right: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 10,
  },
  bl: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 10,
  },
  br: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 10,
  },
} as const;
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8,30,55,0.88)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  art: {
    width: W,
    height: W * 1.25,
    borderRadius: 18,
    overflow: "hidden",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    justifyContent: "space-between",
  },
  frame: {
    position: "absolute",
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.28)",
  },
  corner: {
    position: "absolute",
    width: 18,
    height: 18,
    borderColor: colors.gold,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  brand: { fontFamily: fonts.heading, fontSize: 15, color: colors.white },
  tag: {
    fontFamily: fonts.headingBold,
    fontSize: 9,
    letterSpacing: 2,
    color: "rgba(255,255,255,0.6)",
  },
  center: { alignItems: "center" },
  kicker: {
    fontFamily: fonts.headingBold,
    fontSize: 10,
    letterSpacing: 2.5,
    color: colors.gold,
  },
  medalRing: {
    marginTop: 12,
    padding: 4,
    borderRadius: 46,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.45)",
  },
  medal: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FEF3C7",
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 21,
    color: colors.white,
    textAlign: "center",
    marginTop: 12,
  },
  criterion: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: "rgba(255,255,255,0.78)",
    textAlign: "center",
    marginTop: 4,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: "rgba(251,191,36,0.12)",
    maxWidth: "100%",
  },
  catText: { fontFamily: fonts.bodySemi, fontSize: 10, color: colors.gold },
  bottom: {},
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    marginBottom: 10,
  },
  ownerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: {
    fontFamily: fonts.headingBold,
    fontSize: 8,
    letterSpacing: 1.5,
    color: "rgba(255,255,255,0.55)",
  },
  ownerName: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.white,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    gap: 8,
  },
  code: {
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
    color: "rgba(255,255,255,0.65)",
    letterSpacing: 0.3,
  },
  actions: { flexDirection: "row", gap: 10, width: W, marginTop: 16 },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  btnSolid: { backgroundColor: colors.growthDark },
  btnGhost: { borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)" },
  btnText: { fontFamily: fonts.headingBold, fontSize: 14, color: colors.white },
  msg: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.white,
    marginTop: 10,
    textAlign: "center",
    maxWidth: W,
  },
  closeBtn: { marginTop: 10, paddingHorizontal: 24, paddingVertical: 10 },
  close: {
    fontFamily: fonts.bodySemi,
    color: "rgba(255,255,255,0.85)",
    fontSize: 15,
  },
});
