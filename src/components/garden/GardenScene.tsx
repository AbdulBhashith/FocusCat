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

const GARDEN_HEIGHT = 310;

const HOME_SPOTS = [
  { xPct: 30, yPct: 58 },
  { xPct: 62, yPct: 54 },
  { xPct: 46, yPct: 72 },
  { xPct: 22, yPct: 74 },
  { xPct: 74, yPct: 68 },
  { xPct: 48, yPct: 52 },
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
    const range = 18 + (index % 3) * 10;
    const dur = 3200 + index * 700;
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
        viewBox="0 0 360 310"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="gardenSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.skyTop} />
            <Stop offset="68%" stopColor={colors.skyMid} />
            <Stop offset="100%" stopColor={colors.skyBottom} />
          </LinearGradient>
          <LinearGradient id="meadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.hillMid} />
            <Stop offset="100%" stopColor={colors.hillNear} />
          </LinearGradient>
        </Defs>

        {/* Sky */}
        <Rect x="0" y="0" width="360" height="310" fill="url(#gardenSky)" />

        {/* Sun (Day) or Crescent Moon + Stars (Night) */}
        {isNight ? (
          <G>
            <Circle cx="298" cy="48" r="34" fill="#FFEAA7" opacity={0.14} />
            <Path
              d="M306 27 A21 21 0 1 0 321 63 A17 17 0 1 1 306 27 Z"
              fill="#FFF2C2"
            />
            {[
              [42, 74, 2.1],
              [122, 26, 1.8],
              [162, 68, 1.5],
              [216, 22, 2.2],
              [248, 80, 1.6],
              [334, 90, 1.4],
              [78, 98, 1.3],
            ].map(([x, y, r], i) => (
              <Circle key={i} cx={x} cy={y} r={r} fill="#FFF7D6" opacity={0.9} />
            ))}
          </G>
        ) : (
          <G>
            <Circle cx="302" cy="48" r="34" fill="#FFE8A3" opacity={0.45} />
            <Circle cx="302" cy="48" r="22" fill="#FFD977" />
          </G>
        )}

        {/* Distant rolling hill */}
        <Path d="M0 142 Q90 100 185 130 T360 120 V310 H0 Z" fill={colors.hillFar} />

        {/* Wooden pastel fence */}
        <G>
          <Rect x="0" y="132" width="360" height="6" rx="3" fill={colors.fenceDark} opacity={0.65} />
          <Rect x="0" y="148" width="360" height="6" rx="3" fill={colors.fenceDark} opacity={0.65} />
          {Array.from({ length: 14 }).map((_, i) => (
            <Path
              key={i}
              d={`M${i * 27 + 6} 123 L${i * 27 + 12} 118 L${i * 27 + 18} 123 V166 H${i * 27 + 6} Z`}
              fill={colors.fence}
              stroke={colors.fenceDark}
              strokeWidth={1.2}
            />
          ))}
        </G>

        {/* Foreground Meadow */}
        <Path d="M0 162 Q120 144 220 162 T360 156 V310 H0 Z" fill="url(#meadowGrad)" />

        {/* Stepping Stone Path */}
        <Ellipse cx="152" cy="212" rx="22" ry="9" fill={colors.path} />
        <Ellipse cx="176" cy="240" rx="24" ry="10" fill={colors.path} />
        <Ellipse cx="150" cy="272" rx="26" ry="11" fill={colors.path} />

        {/* Sparkling Pond */}
        <G>
          <Ellipse cx="288" cy="238" rx="54" ry="25" fill={colors.pond} opacity={0.5} />
          <Ellipse cx="288" cy="236" rx="48" ry="21" fill={colors.pond} />
          <Ellipse cx="274" cy="232" rx="18" ry="6" fill={colors.pondLight} opacity={0.8} />
          <Circle cx="305" cy="242" r="8" fill={isNight ? '#3B6F4B' : '#7BB87D'} />
          <Circle cx="309" cy="238" r="3" fill="#F8A8B8" />
        </G>

        {/* Wildflowers */}
        {[
          [34, 198, '#FFF9EB', '#F8C957'],
          [56, 250, '#FAD2DF', '#F8C957'],
          [110, 186, '#FFF9EB', '#FF9B6A'],
          [222, 190, '#E9E0FB', '#F8C957'],
          [242, 276, '#FFF9EB', '#F8C957'],
          [326, 188, '#FAD2DF', '#FFF9EB'],
          [82, 286, '#FFF9EB', '#FF9B6A'],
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
          <Circle cx="24" cy="164" r="20" fill={isNight ? '#2C5C3D' : '#7DBD88'} />
          <Circle cx="46" cy="170" r="14" fill={isNight ? '#356E49' : '#8ECA97'} />
          <Circle cx="342" cy="162" r="22" fill={isNight ? '#2C5C3D' : '#7DBD88'} />
          <Circle cx="318" cy="168" r="15" fill={isNight ? '#356E49' : '#8ECA97'} />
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
