import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '@/theme';
import { PressableScale } from './PressableScale';

/** Opção selecionável. Vibra só quando é selecionada. */
export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: string }) {
  return (
    <PressableScale
      haptic
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      style={[styles.chip, selected && styles.selected]}
    >
      {icon && <MaterialCommunityIcons name={icon as never} size={18} color={selected ? colors.white : colors.deepOcean} />}
      <Text style={[styles.text, selected && { color: colors.white }]}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.deepOcean, borderColor: colors.deepOcean },
  text: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.deepOcean },
});
