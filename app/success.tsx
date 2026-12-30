import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { Sprout, Sparkles } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { FishIcon, FlameIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import { CAT_MAP } from '@/domain/catalog';
import { useFocusCat } from '@/store/FocusCatContext';
import { colors, fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function FloatingFish({ delay, xOffset, size = 28 }: { delay: number; xOffset: number; size?: number }) {
  const ty = useSharedValue(24);
  const op = useSharedValue(0);
  const rot = useSharedValue(-8);

  useEffect(() => {
    ty.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-54, { duration: 1900, easing: Easing.out(Easing.quad) }),
          withTiming(24, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    op.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 400 }),
          withTiming(1, { duration: 950 }),
          withTiming(0, { duration: 550 }),
        ),
        -1,
        false,
      ),
    );
    rot.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(10, { duration: 950, easing: Easing.inOut(Easing.sin) }),
          withTiming(-10, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [delay, ty, op, rot]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [
      { translateX: xOffset },
      { translateY: ty.value },
      { rotate: `${rot.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.floatingFish, animStyle]} pointerEvents="none">
      <FishIcon size={size} color={colors.sky} accent="#CBE8FB" />
    </Animated.View>
  );
}

export default function SuccessScreen() {
  const router = useRouter();
  const { state, activeCat, sendCatToGarden, clearCelebration } = useFocusCat();
  const celebrationRef = useRef(state.lastCelebration);
  if (state.lastCelebration) {
    celebrationRef.current = state.lastCelebration;
  }
  const celebration = celebrationRef.current;

  const heroScale = useSharedValue(0.6);

  useEffect(() => {
    haptics.success();
    heroScale.value = withSpring(1, { damping: 10, stiffness: 180 });
  }, [heroScale]);

  const heroStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heroScale.value }],
  }));

  const catId = celebration?.session.catId ?? activeCat.id;
  const catState = state.cats[catId] ?? activeCat;
  const breed = CAT_MAP[catState.id];
  const reward = celebration?.reward ?? {
    baseFish: 25,
    streakBonus: 0,
    firstTodayBonus: 0,
    totalFish: 25,
    newStreak: Math.max(1, state.streak),
    minutesAdded: 25,
  };
  const taskName = celebration?.session.taskName ?? 'Focused sprint';
  const isBreak = celebration?.session.mode === 'break';

  const handleSendToGarden = () => {
    haptics.success();
    sendCatToGarden(catState.id);
    clearCelebration();
    router.dismissAll();
    router.navigate('/(tabs)/garden');
  };

  const handleDone = () => {
    haptics.tap();
    clearCelebration();
    router.back();
  };

  return (
    <LinearGradient colors={['#FFF3DF', colors.cream, '#EAF6EC']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        {/* Lottie confetti overlay */}
        <View style={styles.confettiWrap} pointerEvents="none">
          <LottieView
            source={require('../assets/lottie/confetti.json')}
            autoPlay
            loop={false}
            style={styles.confetti}
            resizeMode="cover"
          />
        </View>

        <View style={styles.content}>
          {/* Top badge */}
          <Animated.View entering={FadeInDown.delay(80).duration(420)} style={styles.topBadge}>
            <Sparkles size={14} color={colors.honeyDark} />
            <Text style={styles.topBadgeText}>
              {isBreak ? 'BREAK COMPLETE' : 'SESSION COMPLETE'}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(140).duration(450)} style={styles.headingWrap}>
            <Text style={styles.title}>{isBreak ? 'Refreshed & Cozy!' : 'Purr-fect Focus!'}</Text>
            <Text style={styles.subtitle}>
              {catState.nickname || breed.name} loved finishing “{taskName}”!
            </Text>
          </Animated.View>

          {/* Happy Cat Hero + Sparkles Lottie + Floating Fish */}
          <Animated.View style={[styles.catHero, heroStyle]}>
            <View style={styles.sparklesWrap} pointerEvents="none">
              <LottieView
                source={require('../assets/lottie/sparkles.json')}
                autoPlay
                loop
                style={styles.sparkles}
              />
            </View>
            <View style={styles.catGlow} />
            <FloatingFish delay={0} xOffset={-88} size={28} />
            <FloatingFish delay={520} xOffset={84} size={24} />
            <FloatingFish delay={1040} xOffset={-56} size={22} />
            <FloatingFish delay={1450} xOffset={58} size={30} />

            <CatIllustration
              catId={catState.id}
              accessoryId={catState.accessoryId}
              collarColorId={catState.collarColorId}
              mood="happy"
              size={188}
              showShadow
            />
          </Animated.View>

          {/* Reward Breakdown Card */}
          <Animated.View entering={FadeInUp.delay(260).duration(460)} style={styles.cardWrap}>
            <SoftCard tint={colors.creamCard} borderColor="#EFE0C9" lipColor="#E4CFAF" lipHeight={5} radius={radii.xl}>
              <View style={styles.totalRow}>
                <View style={styles.fishCircle}>
                  <FishIcon size={28} color={colors.sky} accent="#D2ECFC" />
                </View>
                <View style={styles.totalTextWrap}>
                  <Text style={styles.totalLabel}>Fish Earned</Text>
                  <Text style={styles.totalValue}>+{reward.totalFish} fish</Text>
                </View>
                <View style={styles.streakChip}>
                  <FlameIcon size={16} color={colors.peach} accent={colors.honey} />
                  <Text style={styles.streakChipText}>{reward.newStreak}d</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.breakdown}>
                <View style={styles.bRow}>
                  <Text style={styles.bLabel}>Focus reward</Text>
                  <Text style={styles.bVal}>+{reward.baseFish}</Text>
                </View>
                {reward.firstTodayBonus > 0 ? (
                  <View style={styles.bRow}>
                    <Text style={styles.bLabel}>First session today</Text>
                    <Text style={[styles.bVal, { color: colors.sageDark }]}>
                      +{reward.firstTodayBonus}
                    </Text>
                  </View>
                ) : null}
                {reward.streakBonus > 0 ? (
                  <View style={styles.bRow}>
                    <Text style={styles.bLabel}>Streak bonus</Text>
                    <Text style={[styles.bVal, { color: colors.peachDark }]}>
                      +{reward.streakBonus}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.bRow}>
                  <Text style={styles.bLabel}>Total fish jar</Text>
                  <Text style={[styles.bVal, { color: colors.skyDark }]}>{state.fish} fish</Text>
                </View>
              </View>
            </SoftCard>
          </Animated.View>

          {/* Action Buttons */}
          <Animated.View entering={FadeInUp.delay(360).duration(460)} style={styles.actions}>
            <TactileButton
              label={`Send ${catState.nickname || breed.name} to Garden`}
              onPress={handleSendToGarden}
              variant="sage"
              size="lg"
              fullWidth
              icon={<Sprout size={20} color={colors.inkInverse} strokeWidth={2.5} />}
            />
            <TactileButton
              label="Focus Again"
              onPress={handleDone}
              variant="cream"
              size="md"
              fullWidth
            />
          </Animated.View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  confettiWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  confetti: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.honeySoft,
    borderColor: '#F3DC9B',
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    marginTop: 8,
  },
  topBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.9,
    color: colors.honeyDark,
  },
  headingWrap: {
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 32,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.inkSoft,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  catHero: {
    width: 260,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparklesWrap: {
    position: 'absolute',
    width: 260,
    height: 260,
  },
  sparkles: {
    width: 260,
    height: 260,
  },
  catGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#FFFDF6',
    opacity: 0.85,
  },
  floatingFish: {
    position: 'absolute',
    top: 86,
  },
  cardWrap: {
    width: '100%',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fishCircle: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: colors.skySoft,
    borderWidth: 1.5,
    borderColor: '#CBE3F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalTextWrap: {
    flex: 1,
  },
  totalLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  totalValue: {
    fontFamily: fonts.black,
    fontSize: 26,
    color: colors.skyDark,
    lineHeight: 30,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.peachSoft,
    borderWidth: 1.5,
    borderColor: '#F6D3C1',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  streakChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    color: colors.peachDark,
  },
  divider: {
    height: 1.5,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  breakdown: {
    gap: 6,
  },
  bRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.inkSoft,
  },
  bVal: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    width: '100%',
    gap: 10,
    marginBottom: 4,
  },
});
