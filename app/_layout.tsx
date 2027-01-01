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
import React, { useCallback, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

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

  const handleSessionComplete = useCallback(() => {
    haptics.success();
    router.push('/success');
  }, [router]);

  return (
    <FocusCatProvider onSessionComplete={handleSessionComplete}>
      <LifeProvider>
        <ThemedStack />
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
