import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useDownloadStore } from '../store/downloadStore';
import { useServersStore } from '../store/serversStore';
import { useThemeStore } from '../store/themeStore';
import { View, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { useColors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

export default function RootLayout() {
  const { loadStoredData } = useAuthStore();
  const [authReady, setAuthReady] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const mode = useThemeStore((s) => s.mode);
  const colors = useColors();
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    loadStoredData().finally(() => setAuthReady(true));
    useDownloadStore.getState().hydrate();
    useServersStore.getState().load();
    useThemeStore.getState().load().finally(() => setThemeReady(true));
  }, []);

  const ready = authReady && fontsLoaded && themeReady;

  const hideSplash = useCallback(async () => {
    if (ready) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  useEffect(() => {
    hideSplash();
  }, [hideSplash]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="server-setup" />
            <Stack.Screen name="login" />
            <Stack.Screen name="home" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="item/[id]" />
            <Stack.Screen name="player/[id]" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="downloads" />
            <Stack.Screen name="search" options={{ presentation: 'modal' }} />
            <Stack.Screen name="dashboard" />
            <Stack.Screen name="quick-connect" options={{ presentation: 'modal' }} />
            <Stack.Screen name="select-server" />
          </Stack>
        </View>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
