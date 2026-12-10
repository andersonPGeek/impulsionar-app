import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/theme';

/** "ImpulsionAR" como no site: Montserrat, "Impulsion" em deep ocean e "AR" em growth. */
export function Wordmark({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <Text style={[styles.base, { fontSize: size, color: light ? colors.white : colors.deepOcean }]} accessibilityRole="header">
      Impulsion<Text style={{ color: colors.growth }}>AR</Text>
    </Text>
  );
}

const styles = StyleSheet.create({ base: { fontFamily: fonts.heading, letterSpacing: -0.5 } });
