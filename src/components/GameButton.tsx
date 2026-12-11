import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '@/theme';
import { PressableScale } from './PressableScale';

type Variant = 'primary' | 'growth' | 'ghost' | 'gold';

const GRADIENTS: Record<Exclude<Variant, 'ghost'>, readonly [string, string]> = {
  primary: [colors.deepOceanLight, colors.deepOcean],
  growth: [colors.growthLight, colors.growthDark],
  gold: ['#FDE68A', colors.goldDark],
};
const EDGE: Record<Variant, string> = {
  primary: colors.deepOceanDark,
  growth: '#0F7A3A',
  gold: '#92400E',
  ghost: 'transparent',
};

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  /** Nome de ícone (MaterialCommunityIcons) ou um elemento pronto. */
  icon?: React.ReactNode | string;
};

/** Botão estilo jogo: gradiente, "borda 3D" embaixo e bounce no toque. */
export function GameButton({ title, onPress, variant = 'growth', loading, disabled, icon }: Props) {
  const isGhost = variant === 'ghost';
  return (
    <PressableScale
      onPress={onPress}
      haptic
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[styles.edge, { backgroundColor: EDGE[variant], opacity: disabled ? 0.5 : 1 }]}
    >
      {isGhost ? (
        <View style={[styles.face, styles.ghost]}>
          <Text style={[styles.label, { color: colors.deepOcean }]}>{title}</Text>
        </View>
      ) : (
        <LinearGradient colors={GRADIENTS[variant]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.face}>
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <View style={styles.row}>
              {typeof icon === 'string' ? <MaterialCommunityIcons name={icon as never} size={20} color={variant === 'gold' ? '#451A03' : colors.white} /> : icon}
              <Text style={[styles.label, variant === 'gold' && { color: '#451A03' }]}>{title}</Text>
            </View>
          )}
        </LinearGradient>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: radius.lg, paddingBottom: 5 },
  face: {
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { flexShrink: 1, textAlign: 'center', fontFamily: fonts.headingBold, fontSize: 16, color: colors.white, letterSpacing: 0.5, textTransform: 'uppercase' },
});
