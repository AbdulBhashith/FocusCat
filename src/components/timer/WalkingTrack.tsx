import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { CatIllustration } from '@/components/cat/CatIllustration';
import type { AccessoryId, CatId, CatMood, CatWellness } from '@/domain/types';
import { useTheme } from '@/store/FocusCatContext';

function AmbientMote({ xPct, delay, color }: { xPct: number; delay: number; color: string }) {
  const ty = useSharedValue(26);
  const op = useSharedValue(0);

  useEffect(() => {
    ty.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-54, { duration: 2800, easing: Easing.out(Easing.quad) }),
          withTiming(26, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    op.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 700 }),
          withTiming(0.75, { duration: 1200 }),
          withTiming(0, { duration: 900 }),
        ),
        -1,
        false,
      ),
    );
  }, [delay, ty, op]);

  const anim = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateY: ty.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.mote,
        { left: `${xPct}%`, backgroundColor: color },
        anim,
      ]}
    />
  );
}

interface WalkingTrackProps {
  catId: CatId;
  accessoryId?: AccessoryId | null;
  collarColorId?: string;
  isRunning: boolean;
  isPaused: boolean;
  mode: 'focus' | 'break';
  wellness?: CatWellness;
  expanded?: boolean;
}

export function WalkingTrack({
  catId,
  accessoryId,
  collarColorId,
  isRunning,
  isPaused,
  mode,
  wellness = 'thriving',
  expanded = false,
}: WalkingTrackProps) {
  const { colors, isNight } = useTheme();
  const scrollX = useSharedValue(0);
  const cloudX = useSharedValue(0);

  useEffect(() => {
    if (isRunning) {
      scrollX.value = withRepeat(
        withTiming(-160, { duration: 2800, easing: Easing.linear }),
        -1,
        false,
      );
      cloudX.value = withRepeat(
        withTiming(-110, { duration: 9000, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      scrollX.value = withTiming(0, { duration: 400 });
      cloudX.value = withTiming(0, { duration: 500 });
    }
  }, [isRunning, scrollX, cloudX]);

  const groundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: scrollX.value }],
  }));

  const cloudStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cloudX.value }],
  }));

  const mood: CatMood = isRunning
    ? 'walking'
    : isPaused
      ? 'sleepy'
      : wellness === 'weak'
        ? 'weak'
        : wellness === 'tired'
          ? 'tired'
          : mode === 'break'
            ? 'happy'
            : 'curious';

  const sceneHeight = expanded ? 228 : 126;
  const catSize = expanded ? 156 : 112;

  return (
    <View
      style={[
        styles.scene,
        {
          height: sceneHeight,
          backgroundColor: colors.trackBg,
          borderColor: colors.trackBorder,
        },
      ]}
    >
      {isNight ? (
        <Svg width="100%" height={expanded ? 110 : 70} viewBox="0 0 340 70" style={styles.nightSky} pointerEvents="none">
          <Circle cx="300" cy="24" r="20" fill="#FFE8A3" opacity={0.16} />
          <Path d="M304 12 A12 12 0 1 0 312 32 A9.5 9.5 0 1 1 304 12 Z" fill="#FFF0BD" />
          {[
            [28, 18, 1.8],
            [64, 34, 1.3],
            [114, 14, 1.9],
            [158, 28, 1.2],
            [212, 16, 1.7],
            [252, 32, 1.4],
          ].map(([x, y, r], i) => (
            <Circle key={i} cx={x} cy={y} r={r} fill="#FFF4C8" opacity={0.85} />
          ))}
        </Svg>
      ) : null}

      <Animated.View style={[styles.clouds, expanded && { top: 18 }, cloudStyle]}>
        <Svg width={520} height={54} viewBox="0 0 520 54" fill="none">
          <Path d="M24 30 C24 22 32 18 39 20 C42 13 54 13 58 21 C65 20 71 25 71 31 H24 Z" fill={colors.cloudColor} opacity={isNight ? 0.55 : 0.85} />
          <Path d="M180 22 C180 15 187 12 193 14 C196 8 206 8 209 15 C215 14 220 18 220 23 H180 Z" fill={colors.cloudColor} opacity={isNight ? 0.48 : 0.75} />
          <Path d="M310 30 C310 22 318 18 325 20 C328 13 340 13 344 21 C351 20 357 25 357 31 H310 Z" fill={colors.cloudColor} opacity={isNight ? 0.55 : 0.85} />
          <Path d="M440 22 C440 15 447 12 453 14 C456 8 466 8 469 15 C475 14 480 18 480 23 H440 Z" fill={colors.cloudColor} opacity={isNight ? 0.48 : 0.75} />
        </Svg>
      </Animated.View>

      {isRunning ? (
        <>
          <AmbientMote xPct={16} delay={0} color={isNight ? '#FFE68C' : '#FFF7C2'} />
          <AmbientMote xPct={29} delay={680} color={isNight ? '#FFE68C' : '#FFD3C0'} />
          <AmbientMote xPct={68} delay={340} color={isNight ? '#FFE68C' : '#FFF7C2'} />
          <AmbientMote xPct={84} delay={1100} color={isNight ? '#FFE68C' : '#CBE8FB'} />
        </>
      ) : null}

      <Animated.View style={[styles.groundStrip, groundStyle]}>
        <Svg width={640} height={expanded ? 74 : 56} viewBox="0 0 640 56" fill="none">
          <Path
            d="M0 24 Q80 10 160 24 T320 24 T480 24 T640 24 V56 H0 Z"
            fill={isNight ? colors.hillMid : mode === 'focus' ? '#B9E2BD' : '#A8DFC6'}
          />
          <Path d="M0 35 H640 V56 H0 Z" fill={colors.path} />
          {[0, 160, 320, 480].map((x) => (
            <React.Fragment key={x}>
              <Ellipse cx={x + 34} cy={45} rx={16} ry={5} fill={isNight ? colors.fenceDark : '#E4CFBA'} opacity={isNight ? 0.65 : 1} />
              <Ellipse cx={x + 112} cy={44} rx={13} ry={4.5} fill={isNight ? colors.fenceDark : '#E6D2BC'} opacity={isNight ? 0.65 : 1} />
              <Circle cx={x + 26} cy={22} r={3.5} fill={isNight ? '#FFE599' : '#FFF7E4'} />
              <Circle cx={x + 26} cy={22} r={1.6} fill={isNight ? '#FFAD5A' : '#F8C957'} />
              <Circle cx={x + 88} cy={18} r={3} fill={isNight ? '#E69FB5' : '#FAD2DF'} />
              <Circle cx={x + 138} cy={24} r={3.2} fill={isNight ? '#FFE599' : '#FFF7E4'} />
              <Circle cx={x + 138} cy={24} r={1.4} fill="#FF9E6D" />
              <Path d={`M${x + 60} 26 Q${x + 58} 19 ${x + 55} 18 M${x + 60} 26 Q${x + 63} 19 ${x + 65} 17`} stroke={isNight ? '#4E8F60' : '#6CA876'} strokeWidth={2} strokeLinecap="round" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>

      <View style={[styles.catSlot, expanded && { marginBottom: 12 }]}>
        <CatIllustration
          catId={catId}
          accessoryId={accessoryId}
          collarColorId={collarColorId}
          mood={mood}
          size={catSize}
          facing="right"
          showShadow
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    justifyContent: 'flex-end',
  },
  nightSky: { position: 'absolute', top: 0, left: 0, right: 0 },
  clouds: { position: 'absolute', top: 6, left: 0 },
  groundStrip: { position: 'absolute', bottom: 0, left: 0 },
  catSlot: { alignItems: 'center', justifyContent: 'flex-end', marginBottom: 4 },
  mote: { position: 'absolute', bottom: 58, width: 8, height: 8, borderRadius: 4, zIndex: 4 },
});
