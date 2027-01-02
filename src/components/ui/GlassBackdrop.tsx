import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/store/FocusCatContext';

/**
 * Ambient Instagram-spectrum gradient backdrop rendered strictly when themeId === 'glass'.
 * Gives translucent frosted glass cards, sheets, and the floating dock genuine color refraction.
 */
export function GlassBackdrop() {
  const { themeId, isNight } = useTheme();
  if (themeId !== 'glass') return null;

  return (
    <View style={styles.root} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="igOrange" cx="16%" cy="10%" rx="62%" ry="46%">
            <Stop offset="0%" stopColor="#F58529" stopOpacity={isNight ? 0.34 : 0.42} />
            <Stop offset="100%" stopColor="#F58529" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="igMagenta" cx="88%" cy="22%" rx="64%" ry="48%">
            <Stop offset="0%" stopColor="#DD2A7B" stopOpacity={isNight ? 0.36 : 0.38} />
            <Stop offset="100%" stopColor="#DD2A7B" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="igViolet" cx="22%" cy="62%" rx="68%" ry="52%">
            <Stop offset="0%" stopColor="#8134AF" stopOpacity={isNight ? 0.34 : 0.28} />
            <Stop offset="100%" stopColor="#8134AF" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="igIndigo" cx="84%" cy="86%" rx="66%" ry="48%">
            <Stop offset="0%" stopColor="#515BD4" stopOpacity={isNight ? 0.32 : 0.30} />
            <Stop offset="100%" stopColor="#515BD4" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        {/* Base canvas */}
        <Rect x="0" y="0" width="400" height="860" fill={isNight ? '#09070D' : '#FAF3FB'} />

        {/* Soft refracted IG spectrum orbs */}
        <Circle cx="65" cy="90" r="245" fill="url(#igOrange)" />
        <Circle cx="355" cy="195" r="255" fill="url(#igMagenta)" />
        <Circle cx="85" cy="540" r="270" fill="url(#igViolet)" />
        <Circle cx="340" cy="740" r="260" fill="url(#igIndigo)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
});
