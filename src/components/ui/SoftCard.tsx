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
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: lipColor ?? colors.lipNeutral,
          paddingBottom: lipHeight,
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
