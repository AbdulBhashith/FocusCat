import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { CatIllustration } from '@/components/cat/CatIllustration';
import type { AccessoryId, CatId, CatMood } from '@/domain/types';

interface WalkingTrackProps {
  catId: CatId;
  accessoryId?: AccessoryId | null;
  collarColorId?: string;
  isRunning: boolean;
  isPaused: boolean;
  mode: 'focus' | 'break';
}

export function WalkingTrack({
  catId,
  accessoryId,
  collarColorId,
  isRunning,
  isPaused,
  mode,
}: WalkingTrackProps) {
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

  const mood: CatMood = isRunning ? 'walking' : isPaused ? 'sleepy' : mode === 'break' ? 'happy' : 'curious';

  return (
    <View style={styles.scene}>
      {/* Drifting subtle clouds */}
      <Animated.View style={[styles.clouds, cloudStyle]}>
        <Svg width={520} height={54} viewBox="0 0 520 54" fill="none">
          <Path d="M24 30 C24 22 32 18 39 20 C42 13 54 13 58 21 C65 20 71 25 71 31 H24 Z" fill="#FFFFFF" opacity={0.85} />
          <Path d="M180 22 C180 15 187 12 193 14 C196 8 206 8 209 15 C215 14 220 18 220 23 H180 Z" fill="#FFFFFF" opacity={0.75} />
          <Path d="M310 30 C310 22 318 18 325 20 C328 13 340 13 344 21 C351 20 357 25 357 31 H310 Z" fill="#FFFFFF" opacity={0.85} />
          <Path d="M440 22 C440 15 447 12 453 14 C456 8 466 8 469 15 C475 14 480 18 480 23 H440 Z" fill="#FFFFFF" opacity={0.75} />
        </Svg>
      </Animated.View>

      {/* Scrolling pastel meadow strip */}
      <Animated.View style={[styles.groundStrip, groundStyle]}>
        <Svg width={640} height={56} viewBox="0 0 640 56" fill="none">
          <Path
            d="M0 24 Q80 10 160 24 T320 24 T480 24 T640 24 V56 H0 Z"
            fill={mode === 'focus' ? '#B9E2BD' : '#A8DFC6'}
          />
          <Path d="M0 35 H640 V56 H0 Z" fill="#F2E2CC" />
          {/* Stepping stones & tufts */}
          {[0, 160, 320, 480].map((x) => (
            <React.Fragment key={x}>
              <Ellipse cx={x + 34} cy={45} rx={16} ry={5} fill="#E4CFBA" />
              <Ellipse cx={x + 112} cy={44} rx={13} ry={4.5} fill="#E6D2BC" />
              <Circle cx={x + 26} cy={22} r={3.5} fill="#FFF7E4" />
              <Circle cx={x + 26} cy={22} r={1.6} fill="#F8C957" />
              <Circle cx={x + 88} cy={18} r={3} fill="#FAD2DF" />
              <Circle cx={x + 138} cy={24} r={3.2} fill="#FFF7E4" />
              <Circle cx={x + 138} cy={24} r={1.4} fill="#FF9E6D" />
              <Path d={`M${x + 60} 26 Q${x + 58} 19 ${x + 55} 18 M${x + 60} 26 Q${x + 63} 19 ${x + 65} 17`} stroke="#6CA876" strokeWidth={2} strokeLinecap="round" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>

      {/* Active Cat on path */}
      <View style={styles.catSlot}>
        <CatIllustration
          catId={catId}
          accessoryId={accessoryId}
          collarColorId={collarColorId}
          mood={mood}
          size={112}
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
    height: 126,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E8F4FC',
    borderWidth: 1.5,
    borderColor: '#D6E7F2',
    justifyContent: 'flex-end',
  },
  clouds: {
    position: 'absolute',
    top: 6,
    left: 0,
  },
  groundStrip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  catSlot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 4,
  },
});
