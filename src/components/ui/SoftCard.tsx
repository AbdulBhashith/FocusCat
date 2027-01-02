import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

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
  const iosShadow = isGlass && Platform.OS === 'ios';

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: isGlass ? 'transparent' : lipColor ?? colors.lipNeutral,
          paddingBottom: effectiveLip,
          borderRadius: radius,
          shadowColor: iosShadow ? (isNight ? '#000000' : '#1E3A5F') : 'transparent',
          shadowOffset: { width: 0, height: iosShadow ? 10 : 0 },
          shadowOpacity: iosShadow ? (isNight ? 0.36 : 0.14) : 0,
          shadowRadius: iosShadow ? 22 : 0,
          // Keep Android elevation at 0 for translucent glass cards so native shadow never bleeds gray inside rgba fills
          elevation: 0,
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
                ? 'rgba(255, 255, 255, 0.28)'
                : 'rgba(255, 255, 255, 0.94)'
              : borderColor ?? colors.border,
            borderLeftColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.20)'
                : 'rgba(255, 255, 255, 0.84)'
              : borderColor ?? colors.border,
            borderBottomColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.06)'
                : 'rgba(255, 255, 255, 0.34)'
              : borderColor ?? colors.border,
            borderRightColor: isGlass
              ? isNight
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.42)'
              : borderColor ?? colors.border,
          },
          contentStyle,
        ]}
      >
        {isGlass ? (
          <>
            <LinearGradient
              pointerEvents="none"
              colors={
                isNight
                  ? [
                      'rgba(255, 255, 255, 0.13)',
                      'rgba(255, 255, 255, 0.03)',
                      'rgba(56, 189, 248, 0.05)',
                    ]
                  : [
                      'rgba(255, 255, 255, 0.62)',
                      'rgba(255, 255, 255, 0.16)',
                      'rgba(56, 189, 248, 0.06)',
                    ]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[
                styles.specularTop,
                {
                  left: Math.min(radius, 18),
                  right: Math.min(radius, 18),
                  backgroundColor: isNight
                    ? 'rgba(255, 255, 255, 0.24)'
                    : 'rgba(255, 255, 255, 0.90)',
                },
              ]}
            />
          </>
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
  specularTop: {
    position: 'absolute',
    top: 0,
    height: 1,
    borderRadius: 1,
  },
});
