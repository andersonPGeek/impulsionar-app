import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius } from '@/theme';

type Props = { icon?: string; label?: string; hint?: string } & React.ComponentProps<typeof TextInput>;

export function Field({ icon, label, hint, multiline, style, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.field, focused && { borderColor: colors.growth }, multiline && { alignItems: 'flex-start' }]}>
        {icon && <MaterialCommunityIcons name={icon as never} size={22} color={focused ? colors.growth : colors.muted} style={multiline && { marginTop: 14 }} />}
        <TextInput
          {...props}
          multiline={multiline}
          accessibilityLabel={label ?? props.placeholder}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          placeholderTextColor={colors.muted}
          style={[styles.input, multiline && { minHeight: 110, textAlignVertical: 'top' }, style]}
        />
      </View>
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.headingSemi, fontSize: 14, color: colors.deepOcean, marginBottom: 6 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  input: { flex: 1, paddingVertical: 14, fontFamily: fonts.body, fontSize: 16, color: colors.deepOcean },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 },
});
