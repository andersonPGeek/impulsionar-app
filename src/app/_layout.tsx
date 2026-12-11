import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { GameScope } from '@/lib/game';
import { SessionProvider, useSession } from '@/lib/session';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Lembretes locais aparecem como banner mesmo com o app aberto.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

function RootNavigator() {
  const { signedIn, loading } = useSession();
  const [fontsLoaded] = useFonts({
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const ready = fontsLoaded && !loading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.soft }, animation: 'fade_from_bottom' }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="objetivo" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="diario/novo" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="diario/index" />
        <Stack.Screen name="carteira" />
        <Stack.Screen name="avatar" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="swot" />
        <Stack.Screen name="niveis" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="metas" />
        <Stack.Screen name="portfolio" />
        <Stack.Screen name="feedbacks" />
        <Stack.Screen name="competencias" />
        <Stack.Screen name="trajetoria" />
        <Stack.Screen name="curriculo" />
        <Stack.Screen name="arvore" />
        <Stack.Screen name="radar/index" />
        <Stack.Screen name="radar/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SessionProvider>
          <StatusBar style="auto" />
          <GameScope>
            <RootNavigator />
            <CelebrationOverlay />
          </GameScope>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
