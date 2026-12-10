import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { captureRef } from 'react-native-view-shot';

import type { Achievement } from '@/game/catalog';
import { parseAvatar } from '@/game/avatars';
import { colors, fonts, goldGradient, nightGradient } from '@/theme';
import { Avatar } from './Avatar';
import { GameButton } from './GameButton';

type Props = {
  achievement: Achievement | null;
  unlockedAt?: string;
  verificationCode?: string | null;
  ownerName: string;
  avatar?: string | null;
  onClose: () => void;
};

/** Arte da conquista (card 4:5 para redes sociais) com baixar e compartilhar. */
export function AchievementShare({ achievement, unlockedAt, verificationCode, ownerName, avatar, onClose }: Props) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState<'baixar' | 'compartilhar' | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!achievement) return null;
  const av = parseAvatar(avatar);
  const date = unlockedAt ? new Date(unlockedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

  const capture = () => captureRef(ref as never, { format: 'png', quality: 1, width: 1080, height: 1350, result: 'tmpfile' });

  const share = async () => {
    setBusy('compartilhar');
    setMsg(null);
    try {
      if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) {
        setMsg('Compartilhar está disponível no app do celular.');
        return;
      }
      const uri = await capture();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `Conquista: ${achievement.name}`, UTI: 'public.png' });
    } catch (e) {
      setMsg(`Não foi possível compartilhar: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    setBusy('baixar');
    setMsg(null);
    try {
      if (Platform.OS === 'web') {
        setMsg('Baixar está disponível no app do celular.');
        return;
      }
      const uri = await capture();
      try {
        const perm = await MediaLibrary.requestPermissionsAsync(true);
        if (!perm.granted) throw new Error('sem permissão');
        await MediaLibrary.Asset.create(uri);
        setMsg('Imagem salva na galeria ✅');
      } catch {
        // Sem acesso à galeria (ex.: Expo Go no Android): abre o menu do sistema para salvar.
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Salvar imagem' });
      }
    } catch (e) {
      setMsg(`Não foi possível baixar: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <Animated.View entering={ZoomIn.springify().damping(14)} style={{ alignItems: 'center' }}>
          {/* A arte que vira imagem */}
          <View ref={ref} collapsable={false} style={styles.art}>
            <LinearGradient colors={nightGradient} style={StyleSheet.absoluteFill} />
            {Array.from({ length: 12 }).map((_, i) => (
              <View key={i} style={[styles.ray, { transform: [{ rotate: `${i * 15}deg` }], backgroundColor: i % 2 ? 'rgba(251,191,36,0.13)' : 'rgba(46,204,112,0.13)' }]} />
            ))}
            <Text style={styles.kicker}>CONQUISTA DESBLOQUEADA</Text>
            <LinearGradient colors={goldGradient} style={styles.medal}>
              <MaterialCommunityIcons name={achievement.icon as never} size={58} color={colors.deepOcean} />
            </LinearGradient>
            <Text style={styles.title}>{achievement.name}</Text>
            <Text style={styles.criterion}>{achievement.criterion}</Text>
            <View style={styles.owner}>
              <Avatar archetype={av?.archetype} tone={av?.tone} size={40} />
              <View>
                <Text style={styles.ownerName}>{ownerName}</Text>
                {date ? <Text style={styles.date}>{date}</Text> : null}
              </View>
            </View>
            <View style={styles.footer}>
              <Text style={styles.brand}>
                Impulsion<Text style={{ color: colors.growth }}>AR</Text>
              </Text>
              <Text style={styles.cat}>
                Certificado de conquista · {achievement.category}
                {verificationCode ? ` · #${verificationCode.slice(0, 8).toUpperCase()}` : ''}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <GameButton title="Baixar" variant="ghost" loading={busy === 'baixar'} onPress={download} />
            </View>
            <View style={{ flex: 1 }}>
              <GameButton title="Compartilhar" loading={busy === 'compartilhar'} onPress={share} />
            </View>
          </View>
          {msg && <Text style={styles.msg}>{msg}</Text>}
          <Text style={styles.close} onPress={onClose}>
            Fechar
          </Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const W = 300;
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,42,75,0.85)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  art: { width: W, height: W * 1.25, borderRadius: 24, overflow: 'hidden', alignItems: 'center', paddingTop: 26, paddingHorizontal: 20 },
  ray: { position: 'absolute', top: W * 0.37 - W, left: W / 2 - 9, width: 18, height: W * 2, borderRadius: 9 },
  kicker: { fontFamily: fonts.heading, fontSize: 12, letterSpacing: 2.5, color: colors.gold },
  medal: { width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: '#FEF3C7', marginTop: 18 },
  title: { fontFamily: fonts.heading, fontSize: 23, color: colors.white, textAlign: 'center', marginTop: 12 },
  criterion: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.growthLight, textAlign: 'center', marginTop: 6 },
  owner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99 },
  ownerName: { fontFamily: fonts.headingBold, fontSize: 14, color: colors.white },
  date: { fontFamily: fonts.body, fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  footer: { position: 'absolute', bottom: 14, alignItems: 'center', left: 16, right: 16 },
  brand: { fontFamily: fonts.heading, fontSize: 20, color: colors.white },
  cat: { fontFamily: fonts.body, fontSize: 10, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12, width: W, marginTop: 18 },
  msg: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.white, marginTop: 10, textAlign: 'center', maxWidth: W },
  close: { fontFamily: fonts.bodySemi, color: 'rgba(255,255,255,0.8)', marginTop: 14, padding: 8 },
});
