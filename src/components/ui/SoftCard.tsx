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
  const effectiveLip = isGlass ? Math.min(lipHeight, 2) : lipHeight;
  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: lipColor ?? colors.lipNeutral,
          paddingBottom: effectiveLip,
          borderRadius: radius,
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
            borderTopColor: isGlass
              ? isNight
                ? 'rgba(226, 232, 240, 0.42)'
                : 'rgba(255, 255, 255, 0.98)'
              : borderColor ?? colors.border,
          },
          contentStyle,
        ]}
      >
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
