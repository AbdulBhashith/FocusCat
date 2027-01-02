import Constants from 'expo-constants';
import {
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { UpdateModal } from '@/components/ui/UpdateModal';
import { checkForAppUpdate, type ReleaseInfo } from '@/domain/updater';
import { FocusCatProvider, useTheme } from '@/store/FocusCatContext';
import { LifeProvider } from '@/store/LifeContext';
import { colors as defaultColors } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStack() {
  const { colors, isNight } = useTheme();
  return (
    <>
      <StatusBar style={isNight ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.cream },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="notes"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="deen"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="split"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="habits"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="success"
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
    </>
  );
}

function AppNavigator() {
  const router = useRouter();
  const [availableUpdate, setAvailableUpdate] = useState<ReleaseInfo | null>(null);
  const [updateVisible, setUpdateVisible] = useState(false);
  const currentVersion = Constants.expoConfig?.version ?? '1.15.0';

  const handleSessionComplete = useCallback(() => {
    haptics.success();
    router.push('/success');
  }, [router]);

  // Silent, non-blocking check against public GitHub Releases once per launch.
  // Fails silently when offline so 100% offline usage is never disrupted.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      void checkForAppUpdate(currentVersion).then((result) => {
        if (!cancelled && result.status === 'update-available') {
          setAvailableUpdate(result.release);
          setUpdateVisible(true);
        }
      });
    }, 2200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentVersion]);

  return (
    <FocusCatProvider onSessionComplete={handleSessionComplete}>
      <LifeProvider>
        <ThemedStack />
        <UpdateModal
          visible={updateVisible}
          currentVersion={currentVersion}
          release={availableUpdate}
          onClose={() => setUpdateVisible(false)}
        />
      </LifeProvider>
    </FocusCatProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: defaultColors.cream,
  },
});
