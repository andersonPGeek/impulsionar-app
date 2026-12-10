import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brandGradient, colors, fonts, radius, shadow } from '@/theme';
import { FloatingParticles } from './FloatingParticles';

type Item = { icon: string; title: string; text: string };

/** Tela-mapa de um "mundo" do app ainda em construção, já com a cara de jogo. */
export function WorldScreen({ title, subtitle, icon, items }: { title: string; subtitle: string; icon: string; items: Item[] }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.soft }} contentContainerStyle={{ paddingBottom: 40 }}>
      <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 24 }]}>
        <FloatingParticles count={10} height={220} />
        <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.heroIcon}>
          <MaterialCommunityIcons name={icon as never} size={40} color={colors.deepOcean} />
        </Animated.View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </LinearGradient>
      <View style={{ padding: 20 }}>
        {items.map((it, i) => (
          <Animated.View key={it.title} entering={FadeInDown.delay(100 * i).springify()} style={styles.node}>
            <View style={styles.nodeDot}>
              <MaterialCommunityIcons name={it.icon as never} size={24} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nodeTitle}>{it.title}</Text>
              <Text style={styles.nodeText}>{it.text}</Text>
            </View>
            <MaterialCommunityIcons name="lock-outline" size={20} color={colors.muted} />
          </Animated.View>
        ))}
        <Text style={styles.soon}>Fases chegando nas próximas versões 🚧</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 32, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  heroIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginBottom: 16, ...shadow.glow },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.white },
  subtitle: { fontFamily: fonts.body, fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6 },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, padding: 16, borderRadius: radius.lg, marginBottom: 12, ...shadow.card },
  nodeDot: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.deepOcean, alignItems: 'center', justifyContent: 'center' },
  nodeTitle: { fontFamily: fonts.headingBold, fontSize: 15, color: colors.deepOcean },
  nodeText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  soon: { textAlign: 'center', marginTop: 12, fontFamily: fonts.bodyMedium, color: colors.muted },
});
