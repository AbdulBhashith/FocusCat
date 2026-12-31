import React, { useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { HeartIcon, SparkleIcon } from '@/components/ui/Icons';
import { CAT_MAP, SHOP_MAP } from '@/domain/catalog';
import { computeCatVitality } from '@/domain/economy';
import type { OwnedCatState, ShopItemId } from '@/domain/types';
import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { GardenDecorSvg } from './GardenDecor';

const GARDEN_HEIGHT = 440;

const HOME_SPOTS = [
  { xPct: 24, yPct: 54 },
  { xPct: 60, yPct: 50 },
  { xPct: 44, yPct: 70 },
  { xPct: 18, yPct: 74 },
  { xPct: 76, yPct: 74 },
  { xPct: 48, yPct: 46 },
];

interface GardenCatActorProps {
  cat: OwnedCatState;
  index: number;
  containerWidth: number;
  onPet: (cat: OwnedCatState) => void;
  showSocialHeart: boolean;
}

function GardenCatActor({
  cat,
  index,
  containerWidth,
  onPet,
  showSocialHeart,
}: GardenCatActorProps) {
  const { colors, getCatVitality } = { ...useTheme(), getCatVitality: (c: OwnedCatState) => computeCatVitality(c) };
  const vitality = getCatVitality(cat);
  const spot = HOME_SPOTS[index % HOME_SPOTS.length];
  const baseLeft = (spot.xPct / 100) * Math.max(containerWidth - 82, 180);
  const baseTop = (spot.yPct / 100) * (GARDEN_HEIGHT - 84);

  const wanderX = useSharedValue(0);
  const bounce = useSharedValue(0);
  const popOpacity = useSharedValue(0);
  const popY = useSharedValue(0);
  const [facing, setFacing] = useState<'left' | 'right'>(index % 2 === 0 ? 'right' : 'left');
  const [isHappy, setIsHappy] = useState(false);

  useEffect(() => {
    const range = 10 + (index % 2) * 4;
    const dur = 4200 + index * 900;
    wanderX.value = withRepeat(
      withSequence(
        withTiming(range, { duration: dur, easing: Easing.inOut(Easing.sin) }),
        withTiming(-range, { duration: dur, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    const id = setInterval(() => {
      setFacing((prev) => (prev === 'right' ? 'left' : 'right'));
    }, dur);
    return () => clearInterval(id);
  }, [index, wanderX]);

  useEffect(() => {
    if (showSocialHeart) {
      popOpacity.value = withSequence(
        withTiming(1, { duration: 220 }),
        withTiming(1, { duration: 900 }),
        withTiming(0, { duration: 400 }),
      );
      popY.value = withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(-24, { duration: 1300, easing: Easing.out(Easing.quad) }),
      );
    }
  }, [showSocialHeart, popOpacity, popY]);

  const actorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: wanderX.value }, { translateY: bounce.value }],
  }));

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: popOpacity.value,
    transform: [{ translateY: popY.value }],
  }));

  const handlePress = () => {
    haptics.purr();
    setIsHappy(true);
    bounce.value = withSequence(
      withSpring(-16, { damping: 10, stiffness: 320 }),
      withSpring(0, { damping: 12, stiffness: 260 }),
    );
    popOpacity.value = withSequence(
      withTiming(1, { duration: 160 }),
      withTiming(1, { duration: 750 }),
      withTiming(0, { duration: 350 }),
    );
    popY.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(-28, { duration: 1100, easing: Easing.out(Easing.quad) }),
    );
    onPet(cat);
    setTimeout(() => setIsHappy(false), 1400);
  };

  const breed = CAT_MAP[cat.id];

  return (
    <Animated.View
      style={[
        styles.catActor,
        {
          left: baseLeft,
          top: baseTop,
          zIndex: Math.round(spot.yPct),
        },
        actorStyle,
      ]}
    >
      <Animated.View
        style={[
          styles.heartBubble,
          { backgroundColor: colors.creamCard, borderColor: colors.blushSoft },
          bubbleStyle,
        ]}
        pointerEvents="none"
      >
        <HeartIcon size={18} color={colors.blush} />
      </Animated.View>

      <Pressable
        onPress={handlePress}
        hitSlop={{ top: 24, bottom: 24, left: 26, right: 26 }}
        accessibilityRole="button"
        accessibilityLabel={`Pet ${cat.nickname || breed.name}`}
        style={styles.catHit}
      >
        <CatIllustration
          catId={cat.id}
          accessoryId={cat.accessoryId}
          collarColorId={cat.collarColorId}
          mood={
            isHappy
              ? 'happy'
              : vitality.wellness === 'weak'
                ? 'weak'
                : vitality.wellness === 'tired'
                  ? 'tired'
                  : index % 3 === 2
                    ? 'resting'
                    : 'curious'
          }
          size={82}
          facing={facing}
        />
        <View
          style={[
            styles.nameTag,
            { backgroundColor: colors.creamCard, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.nameTagText, { color: colors.ink }]}>
            {cat.nickname || breed.name}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

interface GardenSceneProps {
  cats: OwnedCatState[];
  placedItems: ShopItemId[];
  onPetCat: (cat: OwnedCatState) => void;
}

export function GardenScene({ cats, placedItems, onPetCat }: GardenSceneProps) {
  const { colors, isNight } = useTheme();
  const [width, setWidth] = useState(340);
  const [socialPulse, setSocialPulse] = useState(false);

  const cloudDrift = useSharedValue(0);
  const firefly = useSharedValue(0);

  useEffect(() => {
    cloudDrift.value = withRepeat(
      withSequence(
        withTiming(18, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-18, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    firefly.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [cloudDrift, firefly]);

  useEffect(() => {
    if (cats.length < 2) return;
    const id = setInterval(() => {
      setSocialPulse(true);
      setTimeout(() => setSocialPulse(false), 1600);
    }, 5500);
    return () => clearInterval(id);
  }, [cats.length]);

  const cloudStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cloudDrift.value }],
  }));

  const fireflyStyle = useAnimatedStyle(() => ({
    opacity: firefly.value,
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  const renderDecorLayer = (layer: 'back' | 'mid' | 'front') =>
    placedItems
      .map((id) => SHOP_MAP[id])
      .filter((item) => item && item.gardenSpot && item.gardenSpot.layer === layer)
      .map((item) => {
        const spot = item.gardenSpot!;
        const s = 56 * spot.scale;
        return (
          <View
            key={item.id}
            style={[
              styles.decorItem,
              {
                left: (spot.xPct / 100) * width - s / 2,
                top: (spot.yPct / 100) * GARDEN_HEIGHT - s / 2,
                zIndex: layer === 'back' ? 10 : layer === 'mid' ? 40 : 95,
              },
            ]}
            pointerEvents="none"
          >
            <GardenDecorSvg itemId={item.id} size={s} />
          </View>
        );
      });

  return (
    <View
      style={[
        styles.container,
        { borderColor: isNight ? colors.border : '#D6E8D1', backgroundColor: colors.skyTop },
      ]}
      onLayout={onLayout}
    >
      {/* Background sky, sun/moon, stars, hills, fence, pond, flowers */}
      <Svg
        width="100%"
        height={GARDEN_HEIGHT}
        viewBox="0 0 360 440"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="gardenSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.skyTop} />
            <Stop offset="66%" stopColor={colors.skyMid} />
            <Stop offset="100%" stopColor={colors.skyBottom} />
          </LinearGradient>
          <LinearGradient id="meadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.hillMid} />
            <Stop offset="100%" stopColor={colors.hillNear} />
          </LinearGradient>
        </Defs>

        {/* Sky */}
        <Rect x="0" y="0" width="360" height="440" fill="url(#gardenSky)" />

        {/* Sun (Day) or Crescent Moon + Stars (Night) */}
        {isNight ? (
          <G>
            <Circle cx="298" cy="58" r="42" fill="#FFEAA7" opacity={0.14} />
            <Path d="M306 36 A22 22 0 1 0 322 74 A18 18 0 1 1 306 36 Z" fill="#FFF2C2" />
            {[
              [42, 74, 2.2],
              [92, 34, 1.5],
              [128, 86, 1.7],
              [162, 48, 2.0],
              [216, 28, 2.3],
              [248, 92, 1.6],
              [334, 108, 1.4],
              [66, 118, 1.4],
              [194, 112, 1.5],
            ].map(([x, y, r], i) => (
              <Circle key={i} cx={x} cy={y} r={r} fill="#FFF7D6" opacity={0.9} />
            ))}
          </G>
        ) : (
          <G>
            <Circle cx="300" cy="58" r="46" fill="#FFE8A3" opacity={0.28} />
            <Circle cx="300" cy="58" r="34" fill="#FFE8A3" opacity={0.45} />
            <Circle cx="300" cy="58" r="22" fill="#FFD977" />
          </G>
        )}

        {/* Distant rolling hills */}
        <Path d="M0 176 Q90 124 185 162 T360 150 V440 H0 Z" fill={colors.hillFar} />

        {/* Wooden pastel fence */}
        <G>
          <Rect x="0" y="168" width="360" height="6" rx="3" fill={colors.fenceDark} opacity={0.65} />
          <Rect x="0" y="186" width="360" height="6" rx="3" fill={colors.fenceDark} opacity={0.65} />
          {Array.from({ length: 14 }).map((_, i) => (
            <Path
              key={i}
              d={`M${i * 27 + 6} 158 L${i * 27 + 12} 152 L${i * 27 + 18} 158 V206 H${i * 27 + 6} Z`}
              fill={colors.fence}
              stroke={colors.fenceDark}
              strokeWidth={1.2}
            />
          ))}
        </G>

        {/* Foreground Meadow */}
        <Path d="M0 202 Q120 182 220 202 T360 194 V440 H0 Z" fill="url(#meadowGrad)" />

        {/* Stepping Stone Path */}
        <Ellipse cx="152" cy="252" rx="22" ry="9" fill={colors.path} />
        <Ellipse cx="176" cy="292" rx="26" ry="10.5" fill={colors.path} />
        <Ellipse cx="148" cy="336" rx="28" ry="11.5" fill={colors.path} />
        <Ellipse cx="178" cy="382" rx="26" ry="10.5" fill={colors.path} />

        {/* Larger Sparkling Koi Pond */}
        <G>
          <Ellipse cx="282" cy="336" rx="64" ry="30" fill={colors.pond} opacity={0.5} />
          <Ellipse cx="282" cy="334" rx="56" ry="25" fill={colors.pond} />
          <Ellipse cx="264" cy="328" rx="22" ry="7" fill={colors.pondLight} opacity={0.8} />
          <Path d="M292 337 Q299 331 306 337 Q299 343 292 337 Z" fill="#FF986B" />
          <Circle cx="308" cy="342" r="9.5" fill={isNight ? '#3B6F4B' : '#7BB87D'} />
          <Circle cx="313" cy="337" r="3.4" fill="#F8A8B8" />
          <Circle cx="252" cy="344" r="6" fill={isNight ? '#3B6F4B' : '#7BB87D'} />
        </G>

        {/* Wildflowers scattered widely across meadow */}
        {[
          [32, 240, '#FFF9EB', '#F8C957'],
          [58, 308, '#FAD2DF', '#F8C957'],
          [110, 228, '#FFF9EB', '#FF9B6A'],
          [222, 236, '#E9E0FB', '#F8C957'],
          [242, 386, '#FFF9EB', '#F8C957'],
          [326, 232, '#FAD2DF', '#FFF9EB'],
          [82, 376, '#FFF9EB', '#FF9B6A'],
          [44, 404, '#E9E0FB', '#F8C957'],
          [314, 396, '#FAD2DF', '#FFF9EB'],
          [206, 362, '#FFF9EB', '#F8C957'],
        ].map(([x, y, petal, center], idx) => (
          <G key={idx} transform={`translate(${x}, ${y})`}>
            <Circle cx="-3.5" cy="0" r="3" fill={petal as string} opacity={isNight ? 0.8 : 1} />
            <Circle cx="3.5" cy="0" r="3" fill={petal as string} opacity={isNight ? 0.8 : 1} />
            <Circle cx="0" cy="-3.5" r="3" fill={petal as string} opacity={isNight ? 0.8 : 1} />
            <Circle cx="0" cy="3.5" r="3" fill={petal as string} opacity={isNight ? 0.8 : 1} />
            <Circle cx="0" cy="0" r="2.6" fill={center as string} />
          </G>
        ))}

        {/* Bushes along fence corners */}
        <G>
          <Circle cx="24" cy="204" r="24" fill={isNight ? '#2C5C3D' : '#7DBD88'} />
          <Circle cx="52" cy="212" r="16" fill={isNight ? '#356E49' : '#8ECA97'} />
          <Circle cx="342" cy="202" r="26" fill={isNight ? '#2C5C3D' : '#7DBD88'} />
          <Circle cx="312" cy="210" r="17" fill={isNight ? '#356E49' : '#8ECA97'} />
        </G>
      </Svg>

      {/* Soft glowing fireflies at night */}
      {isNight ? (
        <Animated.View style={[StyleSheet.absoluteFill, fireflyStyle]} pointerEvents="none">
          <Svg width="100%" height={GARDEN_HEIGHT} viewBox="0 0 360 310">
            <Circle cx="78" cy="196" r="7" fill="#FFE68C" opacity={0.35} />
            <Circle cx="78" cy="196" r="2.5" fill="#FFF7C7" />
            <Circle cx="234" cy="212" r="8" fill="#FFE68C" opacity={0.32} />
            <Circle cx="234" cy="212" r="2.6" fill="#FFF7C7" />
            <Circle cx="186" cy="172" r="6" fill="#FFE68C" opacity={0.35} />
            <Circle cx="186" cy="172" r="2.2" fill="#FFF7C7" />
            <Circle cx="312" cy="198" r="6.5" fill="#FFE68C" opacity={0.3} />
            <Circle cx="312" cy="198" r="2.3" fill="#FFF7C7" />
          </Svg>
        </Animated.View>
      ) : null}

      {/* Drifting Clouds */}
      <Animated.View style={[styles.clouds, cloudStyle]} pointerEvents="none">
        <Svg width={width} height={82} viewBox="0 0 360 82" fill="none">
          <Path d="M88 54 C88 43 99 38 108 41 C113 29 130 29 136 42 C145 41 154 47 154 56 H88 Z" fill={colors.cloudColor} opacity={isNight ? 0.55 : 0.9} />
          <Path d="M196 34 C196 25 205 21 212 23 C216 14 230 14 234 24 C241 23 248 28 248 35 H196 Z" fill={colors.cloudColor} opacity={isNight ? 0.45 : 0.82} />
        </Svg>
      </Animated.View>

      {/* Back Decorations */}
      {renderDecorLayer('back')}

      {/* Mid Decorations */}
      {renderDecorLayer('mid')}

      {/* Wandering Garden Cats */}
      {cats.map((cat, idx) => (
        <GardenCatActor
          key={cat.id}
          cat={cat}
          index={idx}
          containerWidth={width}
          onPet={onPetCat}
          showSocialHeart={socialPulse && idx < 2}
        />
      ))}

      {/* Front Toys */}
      {renderDecorLayer('front')}

      {/* Subtle corner badge */}
      <View
        style={[
          styles.sceneBadge,
          { backgroundColor: colors.creamCard, borderColor: colors.border },
        ]}
      >
        <SparkleIcon size={13} color={isNight ? colors.honey : colors.honeyDark} />
        <Text style={[styles.sceneBadgeText, { color: colors.inkSoft }]}>
          {cats.length} {cats.length === 1 ? 'cat' : 'cats'} playing
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: GARDEN_HEIGHT,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 2,
  },
  clouds: {
    position: 'absolute',
    top: 4,
    left: 0,
    right: 0,
  },
  decorItem: {
    position: 'absolute',
  },
  catActor: {
    position: 'absolute',
    alignItems: 'center',
  },
  catHit: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heartBubble: {
    position: 'absolute',
    top: -10,
    borderRadius: radii.pill,
    padding: 4,
    borderWidth: 1.5,
    zIndex: 99,
  },
  nameTag: {
    marginTop: -6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    opacity: 0.94,
  },
  nameTagText: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
  },
  sceneBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    opacity: 0.94,
    zIndex: 100,
  },
  sceneBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
});
