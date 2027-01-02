import { LinearGradient } from 'expo-linear-gradient';
import { Cat, LayoutGrid, Sprout, Store, Timer } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export interface CozyTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
  insets: EdgeInsets;
}

export function CozyTabBar({ state, emitter, navigateToTab, insets }: CozyTabBarProps) {
  const { state: appState } = useFocusCat();
  const { colors, isNight, themeId } = useTheme();
  const isGlass = themeId === 'glass';
  const bottomPad = Math.max(insets.bottom, 10);
  const activeRouteName = state.routes[state.index]?.name;
  const showLifeTab = appState.lifeModules.enabled;

  const tabs = [
    {
      name: 'index',
      label: 'Focus',
      color: isNight ? colors.peach : colors.peachDark,
      softBg: colors.peachSoft,
      icon: (focused: boolean, color: string) => (
        <Timer size={21} color={color} strokeWidth={focused ? 2.6 : 2.1} />
      ),
    },
    {
      name: 'garden',
      label: 'Garden',
      color: isNight ? colors.sage : colors.sageDark,
      softBg: colors.sageSoft,
      icon: (focused: boolean, color: string) => (
        <Sprout size={21} color={color} strokeWidth={focused ? 2.6 : 2.1} />
      ),
    },
    {
      name: 'cats',
      label: 'Cats',
      color: isNight ? colors.lavender : colors.lavenderDark,
      softBg: colors.lavenderSoft,
      icon: (focused: boolean, color: string) => (
        <Cat size={21} color={color} strokeWidth={focused ? 2.6 : 2.1} />
      ),
    },
    {
      name: 'shop',
      label: 'Shop',
      color: isNight ? colors.sky : colors.skyDark,
      softBg: colors.skySoft,
      icon: (focused: boolean, color: string) => (
        <Store size={21} color={color} strokeWidth={focused ? 2.6 : 2.1} />
      ),
    },
    {
      name: 'more',
      label: 'Life',
      color: isNight ? colors.blush : colors.blushDark,
      softBg: colors.blushSoft,
      icon: (focused: boolean, color: string) => (
        <LayoutGrid size={21} color={color} strokeWidth={focused ? 2.6 : 2.1} />
      ),
    },
  ];

  return (
    <View style={[styles.outer, { paddingBottom: bottomPad, backgroundColor: isGlass ? 'transparent' : colors.cream }]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: isGlass
              ? isNight
                ? 'rgba(15, 23, 42, 0.62)'
                : 'rgba(255, 255, 255, 0.56)'
              : colors.creamCard,
            borderColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.16)'
                : 'rgba(255, 255, 255, 0.88)'
              : colors.border,
            borderTopColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.30)'
                : 'rgba(255, 255, 255, 0.96)'
              : colors.border,
            borderWidth: isGlass ? 1 : 1.5,
            overflow: isGlass ? 'hidden' : 'visible',
            shadowColor: colors.shadowColor,
            // Avoid muddy Android elevation bleed behind translucent glass dock
            elevation: isGlass && Platform.OS === 'android' ? 0 : 5,
            shadowOpacity: isGlass ? (isNight ? 0.38 : 0.14) : 0.14,
            borderRadius: isGlass ? radii.xl + 4 : radii.xl,
          },
        ]}
      >
        {isGlass ? (
          <>
            <LinearGradient
              pointerEvents="none"
              colors={
                isNight
                  ? ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)', 'rgba(56,189,248,0.06)']
                  : ['rgba(255,255,255,0.68)', 'rgba(255,255,255,0.18)', 'rgba(56,189,248,0.08)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dockSpecular,
                {
                  backgroundColor: isNight
                    ? 'rgba(255, 255, 255, 0.28)'
                    : 'rgba(255, 255, 255, 0.92)',
                },
              ]}
            />
          </>
        ) : null}
        {tabs
          .filter((tab) => tab.name !== 'more' || showLifeTab)
          .map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          const isFocused = activeRouteName === tab.name;
          const tint = isFocused ? tab.color : colors.inkMuted;

          const onPress = () => {
            if (!route || isFocused) return;
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              haptics.select();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={tab.name}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={tab.label}
              style={styles.tabBtn}
            >
              <View style={[styles.pill, isFocused && { backgroundColor: tab.softBg }]}>
                {tab.icon(isFocused, tint)}
              </View>
              <Text
                style={[
                  styles.label,
                  { color: tint, fontFamily: isFocused ? fonts.extraBold : fonts.bold },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: radii.xl,
    borderWidth: 1.5,
    paddingVertical: 8,
    paddingHorizontal: 6,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  pill: {
    width: 48,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.15,
  },
  dockSpecular: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1,
    borderRadius: 1,
  },
});
