import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingLogo } from '@/components/FloatingLogo';
import { GameButton } from '@/components/GameButton';
import { useSession } from '@/lib/session';
import { colors, fonts, radius } from '@/theme';

export default function Entrar() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ modo?: string }>();
  const [cadastro, setCadastro] = useState(params.modo === 'cadastro');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { signIn, signUp } = useSession();

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const doShake = () => {
    shake.set(
      withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  };

  const submit = async () => {
    setMessage(null);
    if (!email || !password || (cadastro && !name)) {
      setMessage('Preencha todos os campos.');
      doShake();
      return;
    }
    setBusy(true);
    const err = cadastro ? await signUp(name.trim(), email.trim(), password) : await signIn(email.trim(), password);
    setBusy(false);
    if (err) {
      setMessage(err);
      doShake();
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.soft }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.root, { paddingTop: insets.top + 12 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.back} onPress={() => router.back()} accessibilityRole="button">
          <MaterialCommunityIcons name="arrow-left" size={18} /> Voltar
        </Text>
        <View style={{ alignItems: 'center' }}>
          <FloatingLogo size={80} />
        </View>
        <Animated.Text entering={FadeInDown} key={String(cadastro)} style={styles.title}>
          {cadastro ? 'Crie seu personagem' : 'Bem-vindo de volta!'}
        </Animated.Text>
        <Text style={styles.subtitle}>{cadastro ? 'Ganhe 100 XP ao concluir seu perfil inicial.' : 'Sua jornada continua de onde parou.'}</Text>

        <Animated.View style={[{ gap: 12, marginTop: 24 }, shakeStyle]}>
          {cadastro && <Field icon="account" placeholder="Como quer ser chamado(a)?" value={name} onChangeText={setName} />}
          <Field icon="email-outline" placeholder="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <Field icon="lock-outline" placeholder="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
        </Animated.View>

        {message && <Text style={styles.message}>{message}</Text>}

        <View style={{ marginTop: 24 }}>
          <GameButton title={cadastro ? 'Criar conta' : 'Entrar'} onPress={submit} loading={busy} />
        </View>
        <Text style={styles.switch} onPress={() => setCadastro((c) => !c)} accessibilityRole="button">
          {cadastro ? 'Já tenho conta. Entrar' : 'Ainda não tenho conta. Criar agora'}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ icon, ...props }: { icon: string } & React.ComponentProps<typeof TextInput>) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, focused && { borderColor: colors.growth }]}>
      <MaterialCommunityIcons name={icon as never} size={22} color={focused ? colors.growth : colors.muted} />
      <TextInput
        {...props}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { padding: 24, flexGrow: 1 },
  back: { fontFamily: fonts.bodySemi, color: colors.deepOcean, fontSize: 15, paddingVertical: 8 },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.deepOcean, textAlign: 'center', marginTop: 8 },
  subtitle: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 6 },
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
  message: { marginTop: 14, fontFamily: fonts.bodyMedium, color: colors.danger, textAlign: 'center' },
  switch: { marginTop: 18, fontFamily: fonts.bodySemi, color: colors.deepOcean, textAlign: 'center', padding: 8 },
});
