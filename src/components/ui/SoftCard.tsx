import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii } from '@/theme/tokens';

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
  tint = colors.creamCard,
  borderColor = colors.border,
  lipColor = colors.lipNeutral,
  lipHeight = 4,
  radius = radii.lg,
}: SoftCardProps) {
  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: lipColor,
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
            backgroundColor: tint,
            borderColor,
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
