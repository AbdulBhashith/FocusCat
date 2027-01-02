import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/store/FocusCatContext';
import { radii } from '@/theme/tokens';

interface SoftCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  tint?: string;
  borderColor?: string;
  lipColor?: string;
  lipHeight?: number;
  radius?: number;
}

export function SoftCard({
  children,
  style,
  contentStyle,
  tint,
  borderColor,
  lipColor,
  lipHeight = 4,
  radius = radii.lg,
}: SoftCardProps) {
  const { colors, themeId, isNight } = useTheme();
  const isGlass = themeId === 'glass';
  const effectiveLip = isGlass ? 0 : lipHeight;
  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: isGlass ? 'transparent' : lipColor ?? colors.lipNeutral,
          paddingBottom: effectiveLip,
          borderRadius: radius,
          shadowColor: isGlass ? (isNight ? '#000000' : '#8134AF') : 'transparent',
          shadowOffset: { width: 0, height: isGlass ? 8 : 0 },
          shadowOpacity: isGlass ? (isNight ? 0.42 : 0.12) : 0,
          shadowRadius: isGlass ? 20 : 0,
          elevation: isGlass ? 4 : 0,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            backgroundColor: tint ?? colors.creamCard,
            borderColor: borderColor ?? colors.border,
            borderRadius: radius,
            borderWidth: isGlass ? 1 : 1.5,
            overflow: isGlass ? 'hidden' : 'visible',
            borderTopColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.30)'
                : 'rgba(255, 255, 255, 0.96)'
              : borderColor ?? colors.border,
            borderLeftColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.24)'
                : 'rgba(255, 255, 255, 0.88)'
              : borderColor ?? colors.border,
            borderBottomColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.38)'
              : borderColor ?? colors.border,
            borderRightColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.10)'
                : 'rgba(255, 255, 255, 0.46)'
              : borderColor ?? colors.border,
          },
          contentStyle,
        ]}
      >
        {isGlass ? (
          <LinearGradient
            pointerEvents="none"
            colors={
              isNight
                ? ['rgba(255, 255, 255, 0.10)', 'rgba(255, 255, 255, 0.02)', 'rgba(221, 42, 123, 0.05)']
                : ['rgba(255, 255, 255, 0.55)', 'rgba(255, 255, 255, 0.12)', 'rgba(129, 52, 175, 0.04)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
  },
  inner: {
    borderWidth: 1.5,
    padding: 16,
  },
});
