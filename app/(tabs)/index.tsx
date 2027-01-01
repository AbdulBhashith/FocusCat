import { useRouter } from 'expo-router';
import { AlertCircle, Check, ChevronRight, History, Minus, Pause, Play, Plus, RotateCcw, Settings, Smartphone } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProgressRing } from '@/components/timer/ProgressRing';
import { TaskComposer } from '@/components/timer/TaskComposer';
import { WalkingTrack } from '@/components/timer/WalkingTrack';
import { FishIcon, PawIcon } from '@/components/ui/Icons';
import { SessionLogModal } from '@/components/ui/SessionLogModal';
import { SettingsModal } from '@/components/ui/SettingsModal';
import { SoftCard } from '@/components/ui/SoftCard';
import { FishPill, StreakPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { BREAK_PRESETS, CAT_MAP, TIMER_PRESETS } from '@/domain/catalog';
import { computeProgress, formatClock } from '@/domain/timer';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function FocusScreen() {
  const router = useRouter();
  const { colors, isNight } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const {
    state,
    activeCat,
    todaySummary,
    remainingSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
    selectPreset,
    setTimerMode,
    setCustomMinutes,
    setTaskName,
    finishTimerNow,
    getCatVitality,
    toggleKeepScreenAwake,
  } = useFocusCat();

  const { activeTimer } = state;
  const isRunning = activeTimer.status === 'running';
  const isPaused = activeTimer.status === 'paused';
  const isIdle = activeTimer.status === 'idle';
  const isFocusSessionActive = isRunning || isPaused;

  const progress = computeProgress(activeTimer.totalSeconds, remainingSeconds);
  const breed = CAT_MAP[activeCat.id];
  const vitality = getCatVitality(activeCat);
  const catName = activeCat.nickname || breed.name;

  const totalMinutes = Math.max(1, Math.round(activeTimer.totalSeconds / 60));
  const fishPreview =
    activeTimer.mode === 'break'
      ? Math.min(2, Math.floor(totalMinutes / 2))
      : totalMinutes;

  const recentSessions = state.sessions.slice(0, 3);

  const companionStatus = isRunning
    ? activeTimer.mode === 'break'
      ? `${catName} is stretching gently`
      : `${catName} is walking with you`
    : isPaused
      ? `${catName} is waiting calmly`
      : vitality.wellness === 'weak' || vitality.wellness === 'tired'
        ? `${catName} needs a meal`
        : `${catName} is ready to focus`;

  const handleFinishNow = () => {
    finishTimerNow();
    router.push('/success');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isFocusSessionActive ? (
          <Animated.View
            entering={FadeIn.duration(360)}
            exiting={FadeOut.duration(220)}
            style={styles.sanctuary}
          >
            <View style={styles.sanctuaryTop}>
              <View
                style={[
                  styles.focusTaskPill,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.liveDot,
                    {
                      backgroundColor: isRunning
                        ? activeTimer.mode === 'focus'
                          ? colors.peach
                          : colors.sage
                        : colors.honey,
                    },
                  ]}
                />
                <Text style={[styles.focusTaskText, { color: colors.ink }]} numberOfLines={1}>
                  {activeTimer.taskName.trim() || 'Focused session'}
                </Text>
              </View>
              <Text style={[styles.sanctuarySub, { color: colors.inkMuted }]}>
                {companionStatus}
              </Text>
            </View>

            <ProgressRing
              size={246}
              strokeWidth={18}
              progress={progress}
              mode={activeTimer.mode}
            >
              <View
                style={[
                  styles.modePill,
                  { backgroundColor: colors.peachSoft },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: isNight ? colors.peach : colors.peachDark },
                  ]}
                >
                  {isPaused ? 'PAUSED' : activeTimer.mode === 'focus' ? 'STAY FOCUSED' : 'COZY BREAK'}
                </Text>
              </View>
              <Text
                style={[styles.sanctuaryClock, { color: colors.ink }]}
                accessibilityLabel={`Timer ${formatClock(remainingSeconds)}`}
              >
                {formatClock(remainingSeconds)}
              </Text>
              <View style={styles.rewardHint}>
                <FishIcon size={15} color={colors.sky} accent="#CBE8FB" />
                <Text style={[styles.rewardHintText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                  +{fishPreview} {fishPreview === 1 ? 'fish' : 'fish'}
                </Text>
              </View>
            </ProgressRing>

            <View style={styles.sanctuaryMeadowWrap}>
              <WalkingTrack
                catId={activeCat.id}
                accessoryId={activeCat.accessoryId}
                collarColorId={activeCat.collarColorId}
                isRunning={isRunning}
                isPaused={isPaused}
                mode={activeTimer.mode}
                wellness={vitality.wellness}
                expanded
              />
            </View>

            <Pressable
              onPress={() => {
                haptics.select();
                toggleKeepScreenAwake();
              }}
              style={[
                styles.awakeChip,
                {
                  backgroundColor: state.keepScreenAwake ? colors.peachSoft : colors.creamCard,
                  borderColor: state.keepScreenAwake ? colors.peach : colors.border,
                },
              ]}
              accessibilityRole="switch"
              accessibilityState={{ checked: state.keepScreenAwake }}
            >
              <Smartphone
                size={13}
                color={state.keepScreenAwake ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.awakeText,
                  { color: state.keepScreenAwake ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted },
                ]}
              >
                Screen Awake: {state.keepScreenAwake ? 'On' : 'Off'}
              </Text>
            </Pressable>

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
                    variant="peach"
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
          </Animated.View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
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
                <StreakPill days={state.streak} compact />
                <FishPill
                  count={state.fish}
                  compact
                  onPress={() => {
                    haptics.select();
                    router.push('/(tabs)/shop');
                  }}
                />
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setSettingsOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Open settings and themes"
                  style={[
                    styles.settingsBtn,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <Settings size={17} color={colors.inkSoft} strokeWidth={2.4} />
                </Pressable>
              </View>
            </View>

            {vitality.wellness === 'tired' || vitality.wellness === 'weak' ? (
              <Pressable
                onPress={() => {
                  haptics.select();
                  router.push('/(tabs)/garden');
                }}
                style={[
                  styles.careBanner,
                  {
                    backgroundColor: vitality.wellness === 'weak' ? colors.blushSoft : colors.honeySoft,
                    borderColor: vitality.wellness === 'weak' ? colors.blush : colors.honey,
                  },
                ]}
              >
                <AlertCircle
                  size={16}
                  color={vitality.wellness === 'weak' ? colors.blushDark : colors.honeyDark}
                />
                <Text
                  style={[
                    styles.careBannerText,
                    { color: vitality.wellness === 'weak' ? colors.blushDark : colors.honeyDark },
                  ]}
                >
                  {catName} is {vitality.wellness}! Tap to feed milk or meat.
                </Text>
              </Pressable>
            ) : null}

            <TaskComposer value={activeTimer.taskName} onChangeText={setTaskName} />

            <View style={styles.timerStage}>
              <ProgressRing
                size={212}
                strokeWidth={15}
                progress={progress}
                mode={activeTimer.mode}
              >
                <View style={[styles.modePill, { backgroundColor: colors.peachSoft }]}>
                  <Text
                    style={[
                      styles.modeText,
                      { color: isNight ? colors.peach : colors.peachDark },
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
                    +{fishPreview} fish
                  </Text>
                </View>
              </ProgressRing>
            </View>

            <WalkingTrack
              catId={activeCat.id}
              accessoryId={activeCat.accessoryId}
              collarColorId={activeCat.collarColorId}
              isRunning={false}
              isPaused={false}
              mode={activeTimer.mode}
              wellness={vitality.wellness}
            />

            {/* Clear Focus vs Break mode switcher so 5m Focus always shows 5 fish! */}
            <View
              style={[
                styles.modeSwitchTrack,
                { backgroundColor: colors.creamMuted, borderColor: colors.border },
              ]}
            >
              {(['focus', 'break'] as const).map((m) => {
                const active = activeTimer.mode === m;
                const activeText = isNight ? colors.peach : colors.peachDark;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      haptics.select();
                      setTimerMode(m);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.modeSwitchTab,
                      active && {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeSwitchText,
                        { color: active ? activeText : colors.inkMuted },
                      ]}
                    >
                      {m === 'focus' ? 'Focus (1m = 1 fish)' : 'Break (rest)'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.presetsRow}>
              {(activeTimer.mode === 'focus' ? TIMER_PRESETS : BREAK_PRESETS).map((preset) => {
                const selected = preset.id === activeTimer.presetId;
                const isBreak = preset.mode === 'break';
                const activeTextColor = isNight ? colors.peach : colors.peachDark;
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
                        backgroundColor: colors.peachSoft,
                        borderColor: colors.peach,
                      },
                    ]}
                  >
                    <Text style={[styles.presetLabel, { color: selected ? activeTextColor : colors.ink }]}>
                      {preset.label}
                    </Text>
                    <Text style={[styles.presetSub, { color: selected ? activeTextColor : colors.inkMuted }]}>
                      {isBreak ? 'break' : 'focus'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Custom Minute Stepper (set any exact duration like 23m in the active mode!) */}
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => {
                  haptics.select();
                  setCustomMinutes(Math.max(1, totalMinutes - 1), activeTimer.mode);
                }}
                accessibilityRole="button"
                accessibilityLabel="Decrease minutes by 1"
                style={[styles.stepBtn, { backgroundColor: colors.creamCard, borderColor: colors.border }]}
              >
                <Minus size={15} color={colors.inkSoft} strokeWidth={2.8} />
              </Pressable>
              <Text style={[styles.stepLabel, { color: colors.inkSoft }]}>
                Custom {activeTimer.mode === 'focus' ? 'Focus' : 'Break'}:{' '}
                <Text style={{ color: colors.ink, fontFamily: fonts.black }}>{totalMinutes} min</Text> ({fishPreview} fish)
              </Text>
              <Pressable
                onPress={() => {
                  haptics.select();
                  setCustomMinutes(Math.min(120, totalMinutes + 1), activeTimer.mode);
                }}
                accessibilityRole="button"
                accessibilityLabel="Increase minutes by 1"
                style={[styles.stepBtn, { backgroundColor: colors.creamCard, borderColor: colors.border }]}
              >
                <Plus size={15} color={colors.inkSoft} strokeWidth={2.8} />
              </Pressable>
            </View>

            {isIdle ? (
              <TactileButton
                label={activeTimer.mode === 'focus' ? 'Start Focus' : 'Start Break'}
                onPress={startTimer}
                variant="peach"
                size="lg"
                fullWidth
                icon={<Play size={20} color={colors.inkInverse} fill={colors.inkInverse} />}
              />
            ) : null}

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

            <View style={styles.logHeader}>
              <View style={styles.logTitleRow}>
                <History size={16} color={colors.inkSoft} strokeWidth={2.5} />
                <Text style={[styles.logTitle, { color: colors.ink }]}>Recent Sessions</Text>
              </View>
              <Pressable
                onPress={() => {
                  haptics.select();
                  setLogOpen(true);
                }}
                style={[styles.viewAllPill, { backgroundColor: colors.peachSoft }]}
                accessibilityRole="button"
                accessibilityLabel="View all session logs"
              >
                <Text style={[styles.viewAllText, { color: isNight ? colors.peach : colors.peachDark }]}>
                  {state.sessions.length > 0 ? `View All (${state.sessions.length})` : 'Open Log'}
                </Text>
                <ChevronRight size={13} color={isNight ? colors.peach : colors.peachDark} strokeWidth={2.8} />
              </Pressable>
            </View>

            {recentSessions.length === 0 ? (
              <SoftCard contentStyle={styles.emptyLog} lipHeight={3}>
                <Text style={[styles.emptyLogText, { color: colors.inkMuted }]}>
                  Complete a session and your named focus logs will appear here.
                </Text>
              </SoftCard>
            ) : (
              <View style={styles.recentList}>
                {recentSessions.map((session) => {
                  const isBreak = session.mode === 'break';
                  const mins = Math.max(1, Math.round(session.durationSeconds / 60));
                  const fish = session.fishEarned + session.bonusFish;
                  return (
                    <Pressable
                      key={session.id}
                      onPress={() => {
                        haptics.select();
                        setLogOpen(true);
                      }}
                    >
                      <SoftCard contentStyle={styles.recentRow} lipHeight={3}>
                        <View
                          style={[
                            styles.modeDot,
                            { backgroundColor: isBreak ? colors.sage : colors.peach },
                          ]}
                        />
                        <View style={styles.flex}>
                          <Text style={[styles.recentName, { color: colors.ink }]} numberOfLines={1}>
                            {session.taskName}
                          </Text>
                          <Text style={[styles.recentMeta, { color: colors.inkMuted }]}>
                            {isBreak ? 'Break' : 'Focus'} • {mins}m • {formatShortTime(session.completedAt)}
                          </Text>
                        </View>
                        <View style={[styles.recentFish, { backgroundColor: colors.skySoft }]}>
                          <FishIcon size={13} color={colors.sky} accent="#CBE8FB" />
                          <Text style={[styles.recentFishText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                            +{fish}
                          </Text>
                        </View>
                      </SoftCard>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenHistory={() => setLogOpen(true)}
      />
      <SessionLogModal visible={logOpen} onClose={() => setLogOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: 13 },
  sanctuary: { flex: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, alignItems: 'center', justifyContent: 'space-between' },
  sanctuaryTop: { alignItems: 'center', gap: 8, width: '100%' },
  focusTaskPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 9, borderRadius: radii.pill, borderWidth: 1.5, maxWidth: '92%' },
  liveDot: { width: 9, height: 9, borderRadius: 5 },
  focusTaskText: { fontFamily: fonts.extraBold, fontSize: 16 },
  sanctuarySub: { fontFamily: fonts.bold, fontSize: 13 },
  sanctuaryClock: { fontFamily: fonts.black, fontSize: 58, lineHeight: 64, fontVariant: ['tabular-nums'], letterSpacing: -1.5 },
  sanctuaryMeadowWrap: { width: '100%' },
  awakeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1.5 },
  awakeText: { fontFamily: fonts.extraBold, fontSize: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandIcon: { width: 40, height: 40, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontFamily: fonts.black, fontSize: 20, lineHeight: 23 },
  brandSub: { fontFamily: fonts.semiBold, fontSize: 12 },
  pills: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  settingsBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  careBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radii.md, borderWidth: 1.5 },
  careBannerText: { flex: 1, fontFamily: fonts.extraBold, fontSize: 12 },
  timerStage: { alignItems: 'center', justifyContent: 'center', marginVertical: 2 },
  modePill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radii.pill, marginBottom: 4 },
  modeText: { fontFamily: fonts.extraBold, fontSize: 11, letterSpacing: 0.9 },
  clockText: { fontFamily: fonts.black, fontSize: 48, lineHeight: 54, fontVariant: ['tabular-nums'], letterSpacing: -1 },
  rewardHint: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  rewardHintText: { fontFamily: fonts.extraBold, fontSize: 13 },
  modeSwitchTrack: { flexDirection: 'row', borderRadius: radii.pill, borderWidth: 1.5, padding: 3, gap: 4 },
  modeSwitchTab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: radii.pill },
  modeSwitchText: { fontFamily: fonts.extraBold, fontSize: 12 },
  presetsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { fontFamily: fonts.bold, fontSize: 12 },
  presetChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radii.md, borderWidth: 1.5 },
  presetLabel: { fontFamily: fonts.extraBold, fontSize: 14 },
  presetSub: { fontFamily: fonts.semiBold, fontSize: 10, marginTop: -1 },
  activeControlsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%' },
  iconCircleBtn: { width: 54, height: 54, borderRadius: radii.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4 },
  summaryRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  statCard: { flex: 1 },
  statContent: { alignItems: 'center', paddingVertical: 11, paddingHorizontal: 8 },
  statValue: { fontFamily: fonts.black, fontSize: 20, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.bold, fontSize: 11, marginTop: 1 },
  logHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  logTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logTitle: { fontFamily: fonts.black, fontSize: 17 },
  viewAllPill: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  viewAllText: { fontFamily: fonts.extraBold, fontSize: 11 },
  emptyLog: { paddingVertical: 14, paddingHorizontal: 14 },
  emptyLogText: { fontFamily: fonts.semiBold, fontSize: 13, textAlign: 'center' },
  recentList: { gap: 8 },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 13 },
  modeDot: { width: 10, height: 10, borderRadius: 5 },
  recentName: { fontFamily: fonts.extraBold, fontSize: 14 },
  recentMeta: { fontFamily: fonts.semiBold, fontSize: 11, marginTop: 1 },
  recentFish: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  recentFishText: { fontFamily: fonts.extraBold, fontSize: 12, fontVariant: ['tabular-nums'] },
});
