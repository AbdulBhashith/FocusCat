import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/store/FocusCatContext';

/**
 * Calm layered aurora mesh + micro-frost grain backdrop for the Glass theme.
 * Rendered strictly when themeId === 'glass' so other themes have zero overhead.
 */
export function GlassBackdrop() {
  const { themeId, isNight } = useTheme();
  if (themeId !== 'glass') return null;

  const grainFill = isNight ? '#FFFFFF' : '#0F172A';
  const grainOpacity = isNight ? 0.045 : 0.032;

  return (
    <View style={styles.root} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <SvgLinearGradient id="glassBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={isNight ? '#060B17' : '#D5E6F7'} />
            <Stop offset="50%" stopColor={isNight ? '#0B1224' : '#E3ECFA'} />
            <Stop offset="100%" stopColor={isNight ? '#08131E' : '#DCEEF0'} />
          </SvgLinearGradient>

          <RadialGradient id="auroraCyan" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={isNight ? '#14B8A6' : '#38BDF8'} stopOpacity={isNight ? 0.42 : 0.46} />
            <Stop offset="60%" stopColor={isNight ? '#0EA5E9' : '#7DD3FC'} stopOpacity={isNight ? 0.16 : 0.18} />
            <Stop offset="100%" stopColor="#38BDF8" stopOpacity={0} />
          </RadialGradient>

          <RadialGradient id="auroraIndigo" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={isNight ? '#6366F1' : '#818CF8'} stopOpacity={isNight ? 0.42 : 0.38} />
            <Stop offset="62%" stopColor={isNight ? '#4F46E5' : '#A5B4FC'} stopOpacity={isNight ? 0.14 : 0.16} />
            <Stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
          </RadialGradient>

          <RadialGradient id="auroraMint" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={isNight ? '#2DD4BF' : '#34D399'} stopOpacity={isNight ? 0.30 : 0.34} />
            <Stop offset="100%" stopColor="#2DD4BF" stopOpacity={0} />
          </RadialGradient>

          <RadialGradient id="auroraViolet" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={isNight ? '#8B5CF6' : '#C084FC'} stopOpacity={isNight ? 0.32 : 0.28} />
            <Stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
          </RadialGradient>

          <SvgLinearGradient id="glassRay" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={isNight ? 0.05 : 0.26} />
            <Stop offset="55%" stopColor="#FFFFFF" stopOpacity={isNight ? 0.01 : 0.06} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </SvgLinearGradient>

          {/* Subtle frosted grain to eliminate digital banding and create tactile glass texture */}
          <Pattern id="frostGrain" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <Circle cx="3" cy="5" r="0.8" fill={grainFill} fillOpacity={grainOpacity} />
            <Circle cx="13" cy="3" r="0.6" fill={grainFill} fillOpacity={grainOpacity * 0.8} />
            <Circle cx="20" cy="11" r="0.7" fill={grainFill} fillOpacity={grainOpacity} />
            <Circle cx="7" cy="15" r="0.65" fill={grainFill} fillOpacity={grainOpacity * 0.9} />
            <Circle cx="16" cy="19" r="0.8" fill={grainFill} fillOpacity={grainOpacity * 0.75} />
            <Circle cx="2" cy="22" r="0.55" fill={grainFill} fillOpacity={grainOpacity * 0.7} />
          </Pattern>
        </Defs>

        {/* Base atmospheric gradient */}
        <Rect x="0" y="0" width="400" height="860" fill="url(#glassBase)" />

        {/* Layered aurora orbs that visibly refract through translucent frosted panels */}
        <Ellipse cx="68" cy="120" rx="235" ry="200" fill="url(#auroraCyan)" />
        <Ellipse cx="350" cy="215" rx="235" ry="210" fill="url(#auroraIndigo)" />
        <Ellipse cx="75" cy="560" rx="240" ry="225" fill="url(#auroraViolet)" />
        <Ellipse cx="325" cy="725" rx="250" ry="215" fill="url(#auroraMint)" />

        {/* Soft crisp diagonal light beam */}
        <Ellipse cx="200" cy="350" rx="290" ry="120" fill="url(#glassRay)" rotation="-28" origin="200, 350" />

        {/* Subtle tactile frosted micro-grain */}
        <Rect x="0" y="0" width="400" height="860" fill="url(#frostGrain)" />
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
