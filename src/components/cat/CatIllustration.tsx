import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { CAT_MAP, COLLAR_MAP } from '@/domain/catalog';
import type { AccessoryId, CatId, CatMood } from '@/domain/types';
import { AccessoryLayer } from './AccessoryLayer';

interface CatIllustrationProps {
  catId: CatId;
  accessoryId?: AccessoryId | null;
  collarColorId?: string;
  mood?: CatMood;
  size?: number;
  facing?: 'left' | 'right';
  showShadow?: boolean;
}

export function CatIllustration({
  catId,
  accessoryId = null,
  collarColorId = 'peach',
  mood = 'curious',
  size = 148,
  facing = 'right',
  showShadow = true,
}: CatIllustrationProps) {
  const breed = CAT_MAP[catId];
  const collar = COLLAR_MAP[collarColorId] ?? COLLAR_MAP.peach;

  const bob = useSharedValue(0);
  const tilt = useSharedValue(0);
  const scaleY = useSharedValue(1);
  const tailSwing = useSharedValue(0);
  const pawStep = useSharedValue(0);

  useEffect(() => {
    if (mood === 'walking') {
      bob.value = withRepeat(
        withSequence(
          withTiming(-6, { duration: 220, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
      tilt.value = withRepeat(
        withSequence(
          withTiming(-3.5, { duration: 440, easing: Easing.inOut(Easing.sin) }),
          withTiming(3.5, { duration: 440, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      scaleY.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 220 }),
          withTiming(0.97, { duration: 220 }),
        ),
        -1,
        false,
      );
      tailSwing.value = withRepeat(
        withSequence(
          withTiming(9, { duration: 360, easing: Easing.inOut(Easing.sin) }),
          withTiming(-9, { duration: 360, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      pawStep.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 220 }),
          withTiming(-1, { duration: 220 }),
        ),
        -1,
        false,
      );
    } else if (mood === 'happy') {
      bob.value = withRepeat(
        withSequence(
          withTiming(-10, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
      tilt.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: 540, easing: Easing.inOut(Easing.sin) }),
          withTiming(4, { duration: 540, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      scaleY.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 280 }),
          withTiming(0.95, { duration: 260 }),
        ),
        -1,
        false,
      );
      tailSwing.value = withRepeat(
        withSequence(
          withTiming(11, { duration: 260, easing: Easing.inOut(Easing.sin) }),
          withTiming(-11, { duration: 260, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      pawStep.value = withTiming(0, { duration: 150 });
    } else if (mood === 'tired' || mood === 'weak') {
      bob.value = withRepeat(
        withSequence(
          withTiming(mood === 'weak' ? 3 : 1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      tilt.value = withTiming(mood === 'weak' ? -6 : -3, { duration: 500 });
      scaleY.value = withTiming(mood === 'weak' ? 0.94 : 0.97, { duration: 400 });
      tailSwing.value = withTiming(-2, { duration: 600 });
      pawStep.value = withTiming(0, { duration: 150 });
    } else if (mood === 'sleepy' || mood === 'resting') {
      bob.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      tilt.value = withTiming(2, { duration: 400 });
      scaleY.value = withRepeat(
        withSequence(
          withTiming(1.025, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.985, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      tailSwing.value = withRepeat(
        withSequence(
          withTiming(4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(-3, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      pawStep.value = withTiming(0, { duration: 150 });
    } else {
      // curious / focused gentle breathing
      bob.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      tilt.value = withRepeat(
        withSequence(
          withTiming(-1.5, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.5, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      scaleY.value = withTiming(1, { duration: 300 });
      tailSwing.value = withRepeat(
        withSequence(
          withTiming(6, { duration: 950, easing: Easing.inOut(Easing.sin) }),
          withTiming(-5, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      pawStep.value = withTiming(0, { duration: 150 });
    }
  }, [mood, bob, tilt, scaleY, tailSwing, pawStep]);

  const bodyAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: facing === 'left' ? -1 : 1 },
      { translateY: bob.value },
      { rotate: `${tilt.value}deg` },
      { scaleY: scaleY.value },
    ],
  }));

  const tailAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: facing === 'left' ? -1 : 1 },
      { rotate: `${tailSwing.value}deg` },
    ],
  }));

  const shadowAnimatedStyle = useAnimatedStyle(() => {
    const factor = 1 + bob.value * 0.015;
    return {
      transform: [{ scaleX: Math.max(0.75, Math.min(1.1, factor)) }],
      opacity: Math.max(0.45, Math.min(1, factor)),
    };
  });

  const leftPawStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: pawStep.value * -4 },
      { translateX: pawStep.value * 3 },
    ],
  }));

  const rightPawStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: pawStep.value * 4 },
      { translateX: pawStep.value * -3 },
    ],
  }));

  const isHappy = mood === 'happy';
  const isSleepy = mood === 'sleepy' || mood === 'resting';
  const isTired = mood === 'tired';
  const isWeak = mood === 'weak';
  const isFocused = mood === 'focused';
  const outline = '#4D3B32';

  return (
    <View style={[styles.root, { width: size, height: size }]}>
      {showShadow ? (
        <Animated.View
          style={[
            styles.shadow,
            {
              width: size * 0.56,
              height: size * 0.09,
              borderRadius: size * 0.05,
              bottom: size * 0.04,
            },
            shadowAnimatedStyle,
          ]}
        />
      ) : null}

      {/* Swaying Tail Layer */}
      <Animated.View style={[StyleSheet.absoluteFill, tailAnimatedStyle]}>
        <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
          <Path
            d="M111 124 C132 122 140 106 135 90 C132 82 125 81 123 87 C121 94 128 97 125 107 C122 114 114 114 109 115"
            fill={breed.id === 'miso' ? breed.baseColor : breed.patchColor}
            stroke={outline}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {breed.id === 'mochi' || breed.id === 'miso' ? (
            <Circle cx="131" cy="86" r="5" fill={breed.id === 'miso' ? breed.bellyColor : '#6D544A'} />
          ) : null}
        </Svg>
      </Animated.View>

      {/* Main Cat Body & Head */}
      <Animated.View style={[StyleSheet.absoluteFill, bodyAnimatedStyle]}>
        <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
          {/* Body silhouette */}
          <Path
            d="M52 103 C44 116 44 136 53 142 C64 148 96 148 107 142 C116 136 116 116 108 103 Z"
            fill={breed.baseColor}
            stroke={outline}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* Body shade */}
          <Ellipse cx="80" cy="141" rx="26" ry="5" fill={breed.shadeColor} opacity={0.55} />

          {/* Belly patch */}
          <Ellipse cx="80" cy="127" rx="18" ry="15" fill={breed.bellyColor} />

          {/* Calico / breed side patch */}
          {breed.id === 'mochi' ? (
            <Ellipse cx="101" cy="120" rx="10" ry="9" fill={breed.patchColor} opacity={0.9} />
          ) : null}

          {breed.id === 'yuzu' || breed.id === 'matcha' ? (
            <G stroke={breed.stripeColor ?? breed.patchColor} strokeWidth={3} strokeLinecap="round" opacity={0.65}>
              <Path d="M49 119 H58" />
              <Path d="M48 128 H56" />
              <Path d="M102 119 H111" />
              <Path d="M104 128 H112" />
            </G>
          ) : null}

          {/* Collar */}
          <Path
            d="M56 105 Q80 115 104 105"
            stroke={collar.hex}
            strokeWidth={7.5}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx="80" cy="112" r="5" fill={collar.bellHex} stroke={outline} strokeWidth={1.8} />
          <Circle cx="80" cy="112.5" r="1.2" fill={outline} />

          {/* Left Ear */}
          <Path
            d="M44 63 L39 32 Q41 26 48 30 L67 45 Z"
            fill={breed.id === 'mochi' ? breed.patchColor : breed.id === 'pudding' ? breed.patchColor : breed.baseColor}
            stroke={outline}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path d="M47 56 L44 37 L60 47 Z" fill={breed.earInnerColor} />

          {/* Right Ear */}
          <Path
            d="M116 63 L121 32 Q119 26 112 30 L93 45 Z"
            fill={breed.id === 'pudding' ? breed.patchColor : breed.baseColor}
            stroke={outline}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path d="M113 56 L116 37 L100 47 Z" fill={breed.earInnerColor} />

          {/* Matcha's signature sprout leaf */}
          {breed.id === 'matcha' && !accessoryId ? (
            <G transform="translate(80, 42)">
              <Path d="M0 4 Q0 -8 9 -10 Q9 2 0 4 Z" fill="#6FB886" stroke="#3F7850" strokeWidth={1.8} />
              <Path d="M0 4 Q-2 -6 -10 -7 Q-9 3 0 4 Z" fill="#8CD09E" stroke="#3F7850" strokeWidth={1.8} />
            </G>
          ) : null}

          {/* Round Head */}
          <Path
            d="M36 78 C36 53 56 41 80 41 C104 41 124 53 124 78 C124 100 105 110 80 110 C55 110 36 100 36 78 Z"
            fill={breed.baseColor}
            stroke={outline}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* Breed forehead / face markings */}
          {breed.id === 'mochi' ? (
            <>
              <Path d="M39 74 C38 56 54 44 71 43 C64 56 58 68 48 76 Z" fill={breed.patchColor} opacity={0.92} />
              <Path d="M107 48 C117 55 122 65 121 75 C112 72 105 63 102 52 Z" fill={breed.stripeColor} opacity={0.85} />
            </>
          ) : null}

          {breed.id === 'yuzu' || breed.id === 'matcha' ? (
            <G stroke={breed.stripeColor ?? breed.patchColor} strokeWidth={3.2} strokeLinecap="round" opacity={0.7}>
              <Path d="M72 47 V56" />
              <Path d="M80 44 V55" />
              <Path d="M88 47 V56" />
            </G>
          ) : null}

          {breed.id === 'miso' ? (
            <Path
              d="M80 68 C73 68 62 79 62 96 C62 105 70 109 80 109 C90 109 98 105 98 96 C98 79 87 68 80 68 Z"
              fill={breed.bellyColor}
            />
          ) : null}

          {breed.id === 'pudding' ? (
            <Ellipse cx="80" cy="83" rx="22" ry="16" fill={breed.patchColor} opacity={0.35} />
          ) : null}

          {breed.id === 'taro' ? (
            <G opacity={0.45}>
              <Ellipse cx="80" cy="54" rx="16" ry="7" fill={breed.patchColor} />
            </G>
          ) : null}

          {/* Rosy cheeks */}
          <Ellipse cx="52" cy="86" rx="8.5" ry="5.2" fill="#F7A7B6" opacity={isWeak ? 0.2 : isTired ? 0.32 : 0.55} />
          <Ellipse cx="108" cy="86" rx="8.5" ry="5.2" fill="#F7A7B6" opacity={isWeak ? 0.2 : isTired ? 0.32 : 0.55} />

          {/* Eyes */}
          {isWeak ? (
            <G stroke={outline} strokeWidth={3} strokeLinecap="round" fill="none">
              <Path d="M56 79 Q63 85 70 79" />
              <Path d="M90 79 Q97 85 104 79" />
              <Path d="M114 55 Q119 63 114 67 Q109 63 114 55 Z" fill="#8CC6EE" stroke="#5A95BE" strokeWidth={1.3} />
            </G>
          ) : isTired ? (
            <G stroke={outline} strokeWidth={2.9} strokeLinecap="round" fill="none">
              <Path d="M55 75 H71" />
              <Path d="M89 75 H105" />
              <Circle cx="63" cy="79" r="3.2" fill={breed.eyeColor} stroke="none" />
              <Circle cx="97" cy="79" r="3.2" fill={breed.eyeColor} stroke="none" />
            </G>
          ) : isHappy ? (
            <G stroke={outline} strokeWidth={3.4} strokeLinecap="round" fill="none">
              <Path d="M56 78 Q63 69 70 78" />
              <Path d="M90 78 Q97 69 104 78" />
            </G>
          ) : isSleepy ? (
            <G stroke={outline} strokeWidth={3.2} strokeLinecap="round" fill="none">
              <Path d="M56 76 Q63 82 70 76" />
              <Path d="M90 76 Q97 82 104 76" />
            </G>
          ) : (
            <G>
              <Circle cx="64" cy="76" r="6.8" fill={breed.eyeColor} />
              <Circle cx="96" cy="76" r="6.8" fill={breed.eyeColor} />
              <Circle cx="62" cy="73.5" r="2.4" fill="#FFFFFF" />
              <Circle cx="94" cy="73.5" r="2.4" fill="#FFFFFF" />
              <Circle cx="66.2" cy="78.2" r="1.1" fill="#FFFFFF" opacity={0.8} />
              <Circle cx="98.2" cy="78.2" r="1.1" fill="#FFFFFF" opacity={0.8} />
              {isFocused ? (
                <G stroke={outline} strokeWidth={2.5} strokeLinecap="round">
                  <Path d="M56 66 L69 69" />
                  <Path d="M104 66 L91 69" />
                </G>
              ) : null}
            </G>
          )}

          {/* Nose & cozy smile */}
          <Path d="M76.5 84.5 Q80 82 83.5 84.5 Q80 89 76.5 84.5 Z" fill={breed.noseColor} />
          <Path
            d={
              isWeak
                ? 'M73.5 92 Q77 89 80 91.5 Q83 89 86.5 92'
                : isTired
                  ? 'M75 91 Q80 89 85 91'
                  : isHappy
                    ? 'M73 89.5 Q76.5 95 80 88.5 Q83.5 95 87 89.5'
                    : 'M74.5 89.5 Q77.5 93 80 89 Q82.5 93 85.5 89.5'
            }
            stroke={outline}
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Whiskers */}
          <G stroke={outline} strokeWidth={1.8} strokeLinecap="round" opacity={0.45}>
            <Path d="M44 82 L31 80" />
            <Path d="M44 88 L32 90" />
            <Path d="M116 82 L129 80" />
            <Path d="M116 88 L128 90" />
          </G>

          {/* Equipped Accessory */}
          <AccessoryLayer accessoryId={accessoryId} />
        </Svg>

        {/* Animated stepping paws attached inside body layer so happy/walk bounce keeps them joined */}
        <Animated.View style={[StyleSheet.absoluteFill, leftPawStyle]} pointerEvents="none">
          <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
            <Ellipse
              cx="64"
              cy="142"
              rx="9"
              ry="6.5"
              fill={breed.id === 'miso' ? breed.bellyColor : breed.baseColor}
              stroke={outline}
              strokeWidth={2.6}
            />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, rightPawStyle]} pointerEvents="none">
          <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
            <Ellipse
              cx="96"
              cy="142"
              rx="9"
              ry="6.5"
              fill={breed.id === 'miso' ? breed.bellyColor : breed.baseColor}
              stroke={outline}
              strokeWidth={2.6}
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadow: {
    position: 'absolute',
    backgroundColor: '#C9B199',
    opacity: 0.45,
  },
});
