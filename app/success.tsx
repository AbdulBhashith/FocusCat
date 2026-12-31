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
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function FloatingFish({ delay, xOffset, size = 28, fishColor }: { delay: number; xOffset: number; size?: number; fishColor: string }) {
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
      <FishIcon size={size} color={fishColor} accent="#CBE8FB" />
    </Animated.View>
  );
}

export default function SuccessScreen() {
  const router = useRouter();
  const { colors, isNight } = useTheme();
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
  const earnedZero = reward.totalFish <= 0;
  const elapsedMinutes = Math.floor((celebration?.session.durationSeconds ?? 0) / 60);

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
    <LinearGradient colors={[...colors.successGrad]} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        {!earnedZero ? (
          <View style={styles.confettiWrap} pointerEvents="none">
            <LottieView
              source={require('../assets/lottie/confetti.json')}
              autoPlay
              loop={false}
              style={styles.confetti}
              resizeMode="cover"
            />
          </View>
        ) : null}

        <View style={styles.content}>
          <Animated.View
            entering={FadeInDown.delay(80).duration(420)}
            style={[
              styles.topBadge,
              { backgroundColor: colors.honeySoft, borderColor: colors.borderStrong },
            ]}
          >
            <Sparkles size={14} color={isNight ? colors.honey : colors.honeyDark} />
            <Text style={[styles.topBadgeText, { color: isNight ? colors.honey : colors.honeyDark }]}>
              {earnedZero
                ? 'ENDED EARLY'
                : isBreak
                  ? 'BREAK COMPLETE'
                  : 'SESSION COMPLETE'}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(140).duration(450)} style={styles.headingWrap}>
            <Text style={[styles.title, { color: colors.ink }]}>
              {earnedZero
                ? 'Almost There!'
                : isBreak
                  ? 'Refreshed & Cozy!'
                  : 'Purr-fect Focus!'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.inkSoft }]}>
              {earnedZero
                ? `Focus at least 1 full minute with ${catState.nickname || breed.name} to earn fish.`
                : `${catState.nickname || breed.name} loved ${elapsedMinutes}m on “${taskName}”!`}
            </Text>
          </Animated.View>

          <Animated.View style={[styles.catHero, heroStyle]}>
            {!earnedZero ? (
              <View style={styles.sparklesWrap} pointerEvents="none">
                <LottieView
                  source={require('../assets/lottie/sparkles.json')}
                  autoPlay
                  loop
                  style={styles.sparkles}
                />
              </View>
            ) : null}
            <View
              style={[
                styles.catGlow,
                { backgroundColor: isNight ? colors.creamCard : '#FFFDF6' },
              ]}
            />
            {!earnedZero ? (
              <>
                <FloatingFish delay={0} xOffset={-88} size={28} fishColor={colors.sky} />
                <FloatingFish delay={520} xOffset={84} size={24} fishColor={colors.sky} />
                <FloatingFish delay={1040} xOffset={-56} size={22} fishColor={colors.sky} />
                <FloatingFish delay={1450} xOffset={58} size={30} fishColor={colors.sky} />
              </>
            ) : null}

            <CatIllustration
              catId={catState.id}
              accessoryId={catState.accessoryId}
              collarColorId={catState.collarColorId}
              mood={earnedZero ? 'sleepy' : 'happy'}
              size={188}
              showShadow
            />
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(260).duration(460)} style={styles.cardWrap}>
            <SoftCard lipHeight={5} radius={radii.xl}>
              <View style={styles.totalRow}>
                <View
                  style={[
                    styles.fishCircle,
                    { backgroundColor: colors.skySoft, borderColor: colors.border },
                  ]}
                >
                  <FishIcon size={28} color={colors.sky} accent="#D2ECFC" />
                </View>
                <View style={styles.totalTextWrap}>
                  <Text style={[styles.totalLabel, { color: colors.inkMuted }]}>
                    {earnedZero ? 'Ended Before 1 Minute' : 'Fish Earned'}
                  </Text>
                  <Text style={[styles.totalValue, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                    {earnedZero ? '0 fish' : `+${reward.totalFish} fish`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.streakChip,
                    { backgroundColor: colors.peachSoft, borderColor: colors.border },
                  ]}
                >
                  <FlameIcon size={16} color={colors.peach} accent={colors.honey} />
                  <Text style={[styles.streakChipText, { color: isNight ? colors.peach : colors.peachDark }]}>
                    {reward.newStreak}d
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.breakdown}>
                <View style={styles.bRow}>
                  <Text style={[styles.bLabel, { color: colors.inkSoft }]}>Focus reward</Text>
                  <Text style={[styles.bVal, { color: colors.ink }]}>+{reward.baseFish}</Text>
                </View>
                {reward.firstTodayBonus > 0 ? (
                  <View style={styles.bRow}>
                    <Text style={[styles.bLabel, { color: colors.inkSoft }]}>First session today</Text>
                    <Text style={[styles.bVal, { color: isNight ? colors.sage : colors.sageDark }]}>
                      +{reward.firstTodayBonus}
                    </Text>
                  </View>
                ) : null}
                {reward.streakBonus > 0 ? (
                  <View style={styles.bRow}>
                    <Text style={[styles.bLabel, { color: colors.inkSoft }]}>Streak bonus</Text>
                    <Text style={[styles.bVal, { color: isNight ? colors.peach : colors.peachDark }]}>
                      +{reward.streakBonus}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.bRow}>
                  <Text style={[styles.bLabel, { color: colors.inkSoft }]}>Total fish jar</Text>
                  <Text style={[styles.bVal, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                    {state.fish} fish
                  </Text>
                </View>
              </View>
            </SoftCard>
          </Animated.View>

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
  gradient: { flex: 1 },
  safe: { flex: 1 },
  confettiWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  confetti: { width: '100%', height: '100%' },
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
  },
  headingWrap: { alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.black, fontSize: 32, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  catHero: {
    width: 260,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparklesWrap: { position: 'absolute', width: 260, height: 260 },
  sparkles: { width: 260, height: 260 },
  catGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    opacity: 0.85,
  },
  floatingFish: { position: 'absolute', top: 86 },
  cardWrap: { width: '100%' },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fishCircle: {
    width: 50,
    height: 50,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalTextWrap: { flex: 1 },
  totalLabel: { fontFamily: fonts.bold, fontSize: 12 },
  totalValue: { fontFamily: fonts.black, fontSize: 26, lineHeight: 30 },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  streakChipText: { fontFamily: fonts.extraBold, fontSize: 14 },
  divider: { height: 1.5, marginVertical: 12 },
  breakdown: { gap: 6 },
  bRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bLabel: { fontFamily: fonts.semiBold, fontSize: 14 },
  bVal: { fontFamily: fonts.extraBold, fontSize: 14, fontVariant: ['tabular-nums'] },
  actions: { width: '100%', gap: 10, marginBottom: 4 },
});
