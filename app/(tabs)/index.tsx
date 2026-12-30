import { useRouter } from 'expo-router';
import { Check, Pause, Pencil, Play, RotateCcw } from 'lucide-react-native';
import React, { useMemo } from 'react';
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
import { CAT_MAP, TIMER_PRESETS } from '@/domain/catalog';
import { computeProgress, formatClock } from '@/domain/timer';
import { useFocusCat } from '@/store/FocusCatContext';
import { colors, fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export default function FocusScreen() {
  const router = useRouter();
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
    <SafeAreaView style={styles.safe} edges={['top']}>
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
              <View style={styles.brandIcon}>
                <PawIcon size={20} color={colors.peach} />
              </View>
              <View>
                <Text style={styles.brandTitle}>FocusCat</Text>
                <Text style={styles.brandSub}>{companionStatus}</Text>
              </View>
            </View>
            <View style={styles.pills}>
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
          <SoftCard
            style={styles.taskCard}
            contentStyle={styles.taskContent}
            tint={colors.creamCard}
            lipHeight={3}
            radius={radii.lg}
          >
            <View style={styles.taskIconWrap}>
              <Pencil size={16} color={colors.peachDark} strokeWidth={2.4} />
            </View>
            <TextInput
              value={activeTimer.taskName}
              onChangeText={setTaskName}
              placeholder="What are we focusing on?"
              placeholderTextColor={colors.inkMuted}
              style={styles.taskInput}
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
                        activeTimer.mode === 'focus' ? colors.peachDark : colors.sageDark,
                    },
                  ]}
                >
                  {activeTimer.mode === 'focus' ? 'FOCUS TIME' : 'COZY BREAK'}
                </Text>
              </View>
              <Text style={styles.clockText} accessibilityLabel={`Timer ${formatClock(remainingSeconds)}`}>
                {formatClock(remainingSeconds)}
              </Text>
              <View style={styles.rewardHint}>
                <FishIcon size={15} color={colors.sky} accent="#CBE8FB" />
                <Text style={styles.rewardHintText}>+{currentPreset.fishHint} fish</Text>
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
                    selected && {
                      backgroundColor: isBreak ? colors.sageSoft : colors.peachSoft,
                      borderColor: isBreak ? colors.sage : colors.peach,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetLabel,
                      selected && {
                        color: isBreak ? colors.sageDark : colors.peachDark,
                      },
                    ]}
                  >
                    {preset.label}
                  </Text>
                  <Text
                    style={[
                      styles.presetSub,
                      selected && {
                        color: isBreak ? colors.sageDark : colors.peachDark,
                      },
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
                  style={styles.iconCircleBtn}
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
                      icon={<Pause size={20} color={colors.ink} fill={colors.ink} />}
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
                  style={[styles.iconCircleBtn, styles.finishCircleBtn]}
                >
                  <Check size={22} color={colors.sageDark} strokeWidth={3} />
                </Pressable>
              </View>
            )}
          </View>

          {/* Today Summary Strip */}
          <View style={styles.summaryRow}>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={styles.statValue}>{todaySummary.sessionsToday}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </SoftCard>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={styles.statValue}>{todaySummary.minutesToday}m</Text>
              <Text style={styles.statLabel}>Focused</Text>
            </SoftCard>
            <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
              <Text style={[styles.statValue, { color: colors.skyDark }]}>
                {todaySummary.fishToday}
              </Text>
              <Text style={styles.statLabel}>Fish Today</Text>
            </SoftCard>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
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
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: colors.peachSoft,
    borderWidth: 1.5,
    borderColor: '#F6D3C1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
    color: colors.ink,
    lineHeight: 23,
  },
  brandSub: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  pills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    backgroundColor: colors.peachSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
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
    color: colors.ink,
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
    color: colors.skyDark,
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
    backgroundColor: colors.creamCard,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  presetLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    color: colors.ink,
  },
  presetSub: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: colors.inkMuted,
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
    backgroundColor: colors.creamCard,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: colors.lipNeutral,
  },
  finishCircleBtn: {
    backgroundColor: colors.sageSoft,
    borderColor: '#BBE0C4',
    borderBottomColor: '#97CCA4',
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
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 1,
  },
});
