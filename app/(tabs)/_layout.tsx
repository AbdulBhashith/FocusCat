import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { GlassBackdrop } from '@/components/ui/GlassBackdrop';
import { CozyTabBar } from '@/components/ui/TabBar';
import { useTheme } from '@/store/FocusCatContext';

export default function TabLayout() {
  const { colors, themeId } = useTheme();
  const isGlass = themeId === 'glass';
  return (
    <View style={[styles.root, { backgroundColor: colors.cream }]}>
      <GlassBackdrop />
      <Tabs
        tabBar={(props) => <CozyTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: isGlass ? 'transparent' : colors.cream },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Focus' }} />
        <Tabs.Screen name="garden" options={{ title: 'Garden' }} />
        <Tabs.Screen name="cats" options={{ title: 'Cats' }} />
        <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
        <Tabs.Screen name="more" options={{ title: 'Life' }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
