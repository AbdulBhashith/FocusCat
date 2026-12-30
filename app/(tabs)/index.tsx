import { useRouter } from 'expo-router';
import { Check, Moon, Palette, Pause, Pencil, Play, RotateCcw, Sun } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProgressRing } from '@/components/timer/ProgressRing';
import { WalkingTrack } from '@/components/timer/WalkingTrack';
import { FishIcon, PawIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { FishPill, StreakPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { ThemePickerModal } from '@/components/ui/ThemePickerModal';
import { CAT_MAP, TIMER_PRESETS } from '@/domain/catalog';
import { computeProgress, formatClock } from '@/domain/timer';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export default function FocusScreen() {
  const router = useRouter();
  const { colors, isNight, toggleAppearance } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);

  const {
    state,
    activeCat,
    todaySummary,
    remainingSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
    selectPreset,
    setTaskName,
    finishTimerNow,
  } = useFocusCat();

  const { activeTimer } = state;
  const isRunning = activeTimer.status === 'running';
  const isPaused = activeTimer.status === 'paused';
  const isIdle = activeTimer.status === 'idle';
  const progress = computeProgress(activeTimer.totalSeconds, remainingSeconds);
  const breed = CAT_MAP[activeCat.id];

  const currentPreset = useMemo(
    () => TIMER_PRESETS.find((p) => p.id === activeTimer.presetId) ?? TIMER_PRESETS[0],
    [activeTimer.presetId],
  );

  const companionStatus = isRunning
    ? activeTimer.mode === 'break'
      ? `${activeCat.nickname || breed.name} is stretching gently`
      : `${activeCat.nickname || breed.name} is walking with you`
    : isPaused
      ? `${activeCat.nickname || breed.name} is waiting calmly`
      : `${activeCat.nickname || breed.name} is ready to focus`;

  const handleFinishNow = () => {
    haptics.success();
    finishTimerNow();
    router.push('/success');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.brandIcon,
                  { backgroundColor: colors.peachSoft, borderColor: colors.border },
                ]}
              >
                <PawIcon size={20} color={colors.peach} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.brandTitle, { color: colors.ink }]}>FocusCat</Text>
                <Text style={[styles.brandSub, { color: colors.inkMuted }]} numberOfLines={1}>
                  {companionStatus}
                </Text>
              </View>
            </View>
            <View style={styles.pills}>
              <Pressable
                onPress={() => {
                  haptics.select();
                  toggleAppearance();
                }}
                accessibilityRole="button"
                accessibilityLabel={isNight ? 'Switch to day mode' : 'Switch to night mode'}
                style={[
                  styles.themeMiniBtn,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                {isNight ? (
                  <Sun size={15} color={colors.honey} strokeWidth={2.5} />
                ) : (
                  <Moon size={15} color={colors.inkSoft} strokeWidth={2.4} />
                )}
              </Pressable>
              <Pressable
                onPress={() => {
                  haptics.select();
                  setThemeOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Open themes"
                style={[
                  styles.themeMiniBtn,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Palette size={15} color={colors.peach} strokeWidth={2.4} />
              </Pressable>
              <StreakPill days={state.streak} compact />
              <FishPill
                count={state.fish}
                compact
                onPress={() => {
                  haptics.select();
                  router.push('/(tabs)/shop');
                }}
              />
            </View>
          </View>

          {/* Task Input Card */}
          <SoftCard style={styles.taskCard} contentStyle={styles.taskContent} lipHeight={3} radius={radii.lg}>
            <View style={[styles.taskIconWrap, { backgroundColor: colors.peachSoft }]}>
              <Pencil size={16} color={isNight ? colors.peach : colors.peachDark} strokeWidth={2.4} />
            </View>
            <TextInput
              value={activeTimer.taskName}
              onChangeText={setTaskName}
              placeholder="What are we focusing on?"
              placeholderTextColor={colors.inkMuted}
              style={[styles.taskInput, { color: colors.ink }]}
              returnKeyType="done"
              maxLength={48}
              accessibilityLabel="Focus task name"
            />
          </SoftCard>

          {/* Main Timer Ring */}
          <View style={styles.timerStage}>
            <ProgressRing
              size={224}
              strokeWidth={16}
              progress={progress}
              mode={activeTimer.mode}
            >
              <View
                style={[
                  styles.modePill,
                  {
                    backgroundColor:
                      activeTimer.mode === 'focus' ? colors.peachSoft : colors.sageSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    {
                      color:
                        activeTimer.mode === 'focus'
                          ? isNight
                            ? colors.peach
                            : colors.peachDark
                          : isNight
                            ? colors.sage
                            : colors.sageDark,
                    },
                  ]}
                >
                  {activeTimer.mode === 'focus' ? 'FOCUS TIME' : 'COZY BREAK'}
                </Text>
              </View>
              <Text
                style={[styles.clockText, { color: colors.ink }]}
                accessibilityLabel={`Timer ${formatClock(remainingSeconds)}`}
              >
                {formatClock(remainingSeconds)}
              </Text>
              <View style={styles.rewardHint}>
                <FishIcon size={15} color={colors.sky} accent="#CBE8FB" />
                <Text style={[styles.rewardHintText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                  +{currentPreset.fishHint} fish
                </Text>
              </View>
            </ProgressRing>
          </View>

          {/* Animated Walking Cat Scene */}
          <WalkingTrack
            catId={activeCat.id}
            accessoryId={activeCat.accessoryId}
            collarColorId={activeCat.collarColorId}
            isRunning={isRunning}
            isPaused={isPaused}
            mode={activeTimer.mode}
          />

          {/* Duration Preset Pills */}
          <View style={styles.presetsRow}>
            {TIMER_PRESETS.map((preset) => {
              const selected = preset.id === activeTimer.presetId;
              const isBreak = preset.mode === 'break';
              const activeTextColor = isBreak
                ? isNight
                  ? colors.sage
                  : colors.sageDark
                : isNight
                  ? colors.peach
                  : colors.peachDark;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    haptics.select();
                    selectPreset(preset.id);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${preset.minutes} minute ${preset.mode}`}
                  style={[
                    styles.presetChip,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                    selected && {
                      backgroundColor: isBreak ? colors.sageSoft : colors.peachSoft,
                      borderColor: isBreak ? colors.sage : colors.peach,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetLabel,
                      { color: selected ? activeTextColor : colors.ink },
                    ]}
                  >
                    {preset.label}
                  </Text>
                  <Text
                    style={[
                      styles.presetSub,
                      { color: selected ? activeTextColor : colors.inkMuted },
                    ]}
                  >
                    {isBreak ? 'break' : 'focus'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Primary Controls */}
          <View style={styles.controls}>
            {isIdle ? (
              <TactileButton
                label={activeTimer.mode === 'focus' ? 'Start Focus' : 'Start Break'}
                onPress={startTimer}
                variant={activeTimer.mode === 'focus' ? 'peach' : 'sage'}
                size="lg"
                fullWidth
                icon={<Play size={20} color={colors.inkInverse} fill={colors.inkInverse} />}
              />
            ) : (
              <View style={styles.activeControlsRow}>
                <Pressable
                  onPress={() => {
                    haptics.tap();
                    resetTimer();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Reset timer"
                  style={[
                    styles.iconCircleBtn,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      borderBottomColor: colors.lipNeutral,
                    },
                  ]}
                >
                  <RotateCcw size={20} color={colors.inkSoft} strokeWidth={2.5} />
                </Pressable>

                <View style={styles.flex}>
                  {isRunning ? (
                    <TactileButton
                      label="Pause"
                      onPress={pauseTimer}
                      variant="honey"
                      size="lg"
                      fullWidth
                      icon={<Pause size={20} color="#3A2B24" fill="#3A2B24" />}
                    />
                  ) : (
                    <TactileButton
                      label="Resume"
                      onPress={startTimer}
                      variant={activeTimer.mode === 'focus' ? 'peach' : 'sage'}
                      size="lg"
                      fullWidth
                      icon={<Play size={20} color={colors.inkInverse} fill={colors.inkInverse} />}
                    />
                  )}
                </View>

                <Pressable
                  onPress={handleFinishNow}
                  accessibilityRole="button"
                  accessibilityLabel="Complete session now"
                  style={[
                    styles.iconCircleBtn,
                    {
                      backgroundColor: colors.sageSoft,
                      borderColor: colors.sage,
                      borderBottomColor: colors.sageDark,
                    },
                  ]}
                >
                  <Check size={22} color={isNight ? colors.sage : colors.sageDark} strokeWidth={3} />
                </Pressable>
              </View>
            )}
          </View>

          {/* Today Summary Strip */}
          <View style={styles.summaryRow}>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={[styles.statValue, { color: colors.ink }]}>{todaySummary.sessionsToday}</Text>
              <Text style={[styles.statLabel, { color: colors.inkMuted }]}>Sessions</Text>
            </SoftCard>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={[styles.statValue, { color: colors.ink }]}>{todaySummary.minutesToday}m</Text>
              <Text style={[styles.statLabel, { color: colors.inkMuted }]}>Focused</Text>
            </SoftCard>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={[styles.statValue, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                {todaySummary.fishToday}
              </Text>
              <Text style={[styles.statLabel, { color: colors.inkMuted }]}>Fish Today</Text>
            </SoftCard>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ThemePickerModal visible={themeOpen} onClose={() => setThemeOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: fonts.black,
    fontSize: 19,
    lineHeight: 22,
  },
  brandSub: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  pills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  themeMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCard: {
    marginTop: 2,
  },
  taskContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 10,
  },
  taskIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 15,
    paddingVertical: 2,
  },
  timerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.pill,
    marginBottom: 4,
  },
  modeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  clockText: {
    fontFamily: fonts.black,
    fontSize: 52,
    lineHeight: 58,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  rewardHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  rewardHintText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  presetLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  presetSub: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    marginTop: -1,
  },
  controls: {
    marginTop: 2,
  },
  activeControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircleBtn: {
    width: 54,
    height: 54,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  statCard: {
    flex: 1,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  statValue: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: fonts.bold,
    fontSize: 11,
    marginTop: 1,
  },
});
