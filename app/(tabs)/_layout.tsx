import { Tabs } from 'expo-router';
import React from 'react';

import { CozyTabBar } from '@/components/ui/TabBar';
import { useTheme } from '@/store/FocusCatContext';

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <CozyTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.cream },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Focus' }} />
      <Tabs.Screen name="garden" options={{ title: 'Garden' }} />
      <Tabs.Screen name="cats" options={{ title: 'Cats' }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
      <Tabs.Screen name="more" options={{ title: 'Life' }} />
    </Tabs>
  );
}
