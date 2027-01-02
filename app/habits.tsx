import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Award,
  Check,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FishIcon } from '@/components/ui/Icons';
import { GlassBackdrop } from '@/components/ui/GlassBackdrop';
import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  HABIT_CATEGORIES,
  HABIT_DAY_MAX_REWARD,
  HABIT_DAY_MIN_REWARD,
  HABIT_STARTER_SUGGESTIONS,
  HABIT_STREAK_MILESTONES,
  computeHabitBestStreak,
  computeHabitStreak,
  computeTodayHabitsSummary,
  getHabitLast7Days,
  isHabitScheduledForDay,
  type HabitCategory,
  type HabitFrequency,
  type HabitItem,
} from '@/domain/habits';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type HabitViewMode = 'daily' | 'weekly';

const FREQUENCY_OPTIONS: readonly { id: HabitFrequency; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekends', label: 'Weekends' },
  { id: 'custom', label: 'Custom' },
];

const WEEKDAY_PILLS: readonly { index: number; initial: string; short: string }[] = [
  { index: 0, initial: 'S', short: 'Sun' },
  { index: 1, initial: 'M', short: 'Mon' },
  { index: 2, initial: 'T', short: 'Tue' },
  { index: 3, initial: 'W', short: 'Wed' },
  { index: 4, initial: 'T', short: 'Thu' },
  { index: 5, initial: 'F', short: 'Fri' },
  { index: 6, initial: 'S', short: 'Sat' },
];

const CATEGORY_LABEL_MAP: Record<HabitCategory, string> = HABIT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<HabitCategory, string>,
);

const CATEGORY_COLOR_MAP: Record<HabitCategory, string> = HABIT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.colorHex;
    return acc;
  },
  {} as Record<HabitCategory, string>,
);

const MILESTONE_CAPTION = HABIT_STREAK_MILESTONES.map(
  (m) => `${m.days}d (+${m.fish})`,
).join(', ');

function parseLocalDayKey(dayKey: string): Date {
  const parts = dayKey.split('-').map(Number);
  const y = Number.isFinite(parts[0]) ? parts[0] : 1970;
  const m = Number.isFinite(parts[1]) ? parts[1] : 1;
  const d = Number.isFinite(parts[2]) ? parts[2] : 1;
  return new Date(y, m - 1, d);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (full.length !== 6) return `rgba(139, 126, 116, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (![r, g, b].every((n) => Number.isFinite(n))) {
    return `rgba(139, 126, 116, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatFrequencyBadge(habit: HabitItem): string | null {
  switch (habit.frequency) {
    case 'daily':
      return null;
    case 'weekdays':
      return 'Weekdays';
    case 'weekends':
      return 'Weekends';
    case 'custom': {
      const days = [...(habit.customDays ?? [])].sort((a, b) => a - b);
      if (days.length === 0) return 'No days';
      if (days.length === 7) return null;
      return days.map((d) => WEEKDAY_PILLS[d]?.short ?? '').filter(Boolean).join(', ');
    }
    default:
      return null;
  }
}

function formatDayNumber(dayKey: string): string {
  const parts = dayKey.split('-');
  const d = Number(parts[2]);
  return Number.isFinite(d) ? String(d) : '';
}

export default function HabitsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { awardBonusFish } = useFocusCat();
  const { colors, isNight } = useTheme();
  const {
    hydrated,
    habits,
    todayDayKey,
    pendingTodayHabitFish,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
    claimPendingHabitRewards,
  } = useLife();

  const [viewMode, setViewMode] = useState<HabitViewMode>('daily');

  // Reward / status toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastIsMilestone, setToastIsMilestone] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastProgress = useSharedValue(0);
  const claimedDayRef = useRef<string | null>(null);

  // Create / Edit modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<HabitCategory>('health');
  const [draftColorHex, setDraftColorHex] = useState(CATEGORY_COLOR_MAP.health);
  const [draftFrequency, setDraftFrequency] = useState<HabitFrequency>('daily');
  const [draftCustomDays, setDraftCustomDays] = useState<number[]>([1, 3, 5]);
  const [draftGoalNote, setDraftGoalNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const toastAnimatedStyle = useAnimatedStyle(() => ({
    opacity: toastProgress.value,
    transform: [{ translateY: (1 - toastProgress.value) * -14 }],
  }));

  const showToast = useCallback(
    (message: string, isMilestone = false, durationMs = 2600) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastIsMilestone(isMilestone);
      setToastMessage(message);
      toastProgress.value = withSpring(1, { damping: 16, stiffness: 300 });

      toastTimerRef.current = setTimeout(() => {
        toastProgress.value = withTiming(0, { duration: 240 });
        toastTimerRef.current = setTimeout(() => {
          setToastMessage(null);
        }, 250);
      }, durationMs);
    },
    [toastProgress],
  );

  // Settle completed habit days from prior days on mount (after hydration)
  useEffect(() => {
    if (!hydrated || claimedDayRef.current === todayDayKey) return;
    claimedDayRef.current = todayDayKey;
    const res = claimPendingHabitRewards();
    if (res.fishAwarded > 0) {
      awardBonusFish(res.fishAwarded);
      haptics.success();
      const sourceLabel =
        res.settledDays.length > 1
          ? `${res.settledDays.length} days`
          : "yesterday's habits";
      const message =
        res.milestoneFish > 0
          ? res.dayFish > 0
            ? `+${res.fishAwarded} fish earned from ${sourceLabel} (+${res.milestoneFish} streak bonus!)`
            : `+${res.fishAwarded} fish streak milestone bonus!`
          : `+${res.fishAwarded} fish earned from ${sourceLabel}!`;
      showToast(message, res.milestoneFish > 0, 3400);
    }
  }, [awardBonusFish, claimPendingHabitRewards, hydrated, showToast, todayDayKey]);

  const summary = useMemo(
    () => computeTodayHabitsSummary(habits, todayDayKey),
    [habits, todayDayKey],
  );

  const { scheduledTodayHabits, restDayHabits } = useMemo(() => {
    const scheduled: HabitItem[] = [];
    const rest: HabitItem[] = [];
    for (const habit of habits) {
      if (isHabitScheduledForDay(habit, todayDayKey)) {
        scheduled.push(habit);
      } else {
        rest.push(habit);
      }
    }
    return { scheduledTodayHabits: scheduled, restDayHabits: rest };
  }, [habits, todayDayKey]);

  const progressRatio =
    summary.scheduledToday > 0
      ? Math.min(1, summary.completedToday / summary.scheduledToday)
      : 0;
  const allScheduledDone =
    summary.scheduledToday > 0 && summary.completedToday === summary.scheduledToday;

  const openCreateModal = useCallback(() => {
    haptics.tap();
    setEditingHabit(null);
    setDraftTitle('');
    setDraftCategory('health');
    setDraftColorHex(CATEGORY_COLOR_MAP.health);
    setDraftFrequency('daily');
    setDraftCustomDays([1, 3, 5]);
    setDraftGoalNote('');
    setFormError(null);
    setModalVisible(true);
  }, []);

  const openEditModal = useCallback((habit: HabitItem) => {
    haptics.tap();
    setEditingHabit(habit);
    setDraftTitle(habit.title);
    setDraftCategory(habit.category);
    setDraftColorHex(habit.colorHex || CATEGORY_COLOR_MAP[habit.category]);
    setDraftFrequency(habit.frequency);
    setDraftCustomDays(
      habit.customDays && habit.customDays.length > 0
        ? [...habit.customDays].sort((a, b) => a - b)
        : [1, 3, 5],
    );
    setDraftGoalNote(habit.goalNote ?? '');
    setFormError(null);
    setModalVisible(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalVisible(false);
    setFormError(null);
  }, []);

  const handleSelectCategory = useCallback((category: HabitCategory) => {
    haptics.select();
    setDraftCategory(category);
    setDraftColorHex(CATEGORY_COLOR_MAP[category]);
  }, []);

  const handleSelectFrequency = useCallback((freq: HabitFrequency) => {
    haptics.select();
    setDraftFrequency(freq);
    setFormError(null);
  }, []);

  const handleToggleCustomDay = useCallback((dayIndex: number) => {
    haptics.select();
    setDraftCustomDays((prev) => {
      if (prev.includes(dayIndex)) {
        return prev.filter((d) => d !== dayIndex);
      }
      return [...prev, dayIndex].sort((a, b) => a - b);
    });
    setFormError(null);
  }, []);

  const handleQuickAddStarter = useCallback(
    (suggestion: (typeof HABIT_STARTER_SUGGESTIONS)[number]) => {
      const created = addHabit({
        title: suggestion.title,
        category: suggestion.category,
        colorHex: suggestion.colorHex,
        frequency: suggestion.frequency,
        goalNote: suggestion.goalNote,
      });
      if (created) {
        haptics.success();
      }
    },
    [addHabit],
  );

  const handleSaveHabit = useCallback(() => {
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) {
      setFormError('Give your habit a short name first.');
      haptics.warning();
      return;
    }
    if (draftFrequency === 'custom' && draftCustomDays.length === 0) {
      setFormError('Pick at least one weekday for your custom schedule.');
      haptics.warning();
      return;
    }

    const trimmedNote = draftGoalNote.trim();
    if (editingHabit) {
      updateHabit(editingHabit.id, {
        title: trimmedTitle,
        category: draftCategory,
        colorHex: draftColorHex,
        frequency: draftFrequency,
        customDays: draftFrequency === 'custom' ? draftCustomDays : undefined,
        goalNote: trimmedNote,
      });
      haptics.success();
    } else {
      addHabit({
        title: trimmedTitle,
        category: draftCategory,
        colorHex: draftColorHex,
        frequency: draftFrequency,
        customDays: draftFrequency === 'custom' ? draftCustomDays : undefined,
        goalNote: trimmedNote || undefined,
      });
      haptics.success();
    }
    setModalVisible(false);
    setFormError(null);
  }, [
    addHabit,
    draftCategory,
    draftColorHex,
    draftCustomDays,
    draftFrequency,
    draftGoalNote,
    draftTitle,
    editingHabit,
    updateHabit,
  ]);

  const handleDeleteHabit = useCallback(() => {
    if (!editingHabit) return;
    const target = editingHabit;
    Alert.alert(
      'Delete habit?',
      `Remove "${target.title}" and its streak history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteHabit(target.id);
            haptics.warning();
            setModalVisible(false);
          },
        },
      ],
    );
  }, [deleteHabit, editingHabit]);

  const handleToggleHabitDay = useCallback(
    (habit: HabitItem, dayKey: string) => {
      const { completed, estimatedDayFish } = toggleHabitCompletion(habit.id, dayKey);
      if (dayKey !== todayDayKey) {
        haptics.select();
        showToast('Updated habit log', false, 2200);
        return;
      }
      if (completed) {
        haptics.tap();
        showToast(`Saved! +${estimatedDayFish} fish pending tomorrow`, false, 2400);
      } else {
        haptics.select();
        showToast(
          estimatedDayFish > 0
            ? `Updated • +${estimatedDayFish} fish pending tomorrow`
            : 'Unchecked • no fish deducted',
          false,
          2400,
        );
      }
    },
    [showToast, todayDayKey, toggleHabitCompletion],
  );

  const renderDailyHabitCard = (habit: HabitItem, isRestDay: boolean) => {
    const done = habit.completedDayKeys.includes(todayDayKey);
    const streak = computeHabitStreak(habit, todayDayKey);
    const freqBadge = formatFrequencyBadge(habit);
    const categoryLabel = CATEGORY_LABEL_MAP[habit.category] ?? 'Other';
    const accent = habit.colorHex || CATEGORY_COLOR_MAP[habit.category];
    const pillBg = hexToRgba(accent, isNight ? 0.22 : 0.14);
    const pillBorder = hexToRgba(accent, isNight ? 0.42 : 0.3);

    return (
      <SoftCard
        key={habit.id}
        lipHeight={3}
        radius={radii.lg}
        style={isRestDay ? styles.restCardWrap : undefined}
        tint={done && !isRestDay ? hexToRgba(accent, isNight ? 0.12 : 0.06) : colors.creamCard}
        borderColor={done ? hexToRgba(accent, isNight ? 0.45 : 0.38) : colors.border}
        contentStyle={styles.habitCardContent}
      >
        <View style={styles.habitRow}>
          <Pressable
            onPress={() => handleToggleHabitDay(habit, todayDayKey)}
            style={({ pressed }) => [
              styles.checkCircle,
              done
                ? {
                    backgroundColor: accent,
                    borderColor: accent,
                  }
                : {
                    backgroundColor: hexToRgba(accent, isNight ? 0.16 : 0.09),
                    borderColor: accent,
                  },
              { transform: [{ scale: pressed ? 0.92 : 1 }] },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={`Mark ${habit.title} as ${done ? 'incomplete' : 'done'}`}
            hitSlop={6}
          >
            {done ? (
              <Check size={20} color="#FFFFFF" strokeWidth={3.1} />
            ) : (
              <View style={[styles.checkInnerDot, { backgroundColor: accent }]} />
            )}
          </Pressable>

          <View style={styles.habitMain}>
            <Text
              style={[
                styles.habitTitle,
                { color: done ? colors.inkMuted : colors.ink },
                done && styles.habitTitleDone,
              ]}
              numberOfLines={2}
            >
              {habit.title}
            </Text>

            <View style={styles.habitMetaRow}>
              <View
                style={[
                  styles.categoryPill,
                  { backgroundColor: pillBg, borderColor: pillBorder },
                ]}
              >
                <View style={[styles.categoryDot, { backgroundColor: accent }]} />
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: isNight ? colors.ink : colors.inkSoft },
                  ]}
                  numberOfLines={1}
                >
                  {categoryLabel}
                </Text>
              </View>

              {freqBadge ? (
                <View
                  style={[
                    styles.freqPill,
                    {
                      backgroundColor: colors.creamMuted,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.freqPillText, { color: colors.inkMuted }]}
                    numberOfLines={1}
                  >
                    {freqBadge}
                  </Text>
                </View>
              ) : null}
            </View>

            {habit.goalNote ? (
              <Text
                style={[styles.habitGoalNote, { color: colors.inkMuted }]}
                numberOfLines={2}
              >
                {habit.goalNote}
              </Text>
            ) : null}
          </View>

          <View style={styles.habitRight}>
            {streak > 0 ? (
              <View
                style={[
                  styles.streakPill,
                  {
                    backgroundColor: colors.honeySoft,
                    borderColor: isNight ? 'rgba(249, 207, 104, 0.35)' : colors.honey,
                  },
                ]}
              >
                <Flame
                  size={13}
                  color={isNight ? colors.honey : colors.peachDark}
                  fill={colors.honey}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.streakPillText,
                    { color: isNight ? colors.honey : '#7A4B10' },
                  ]}
                >
                  {streak}d
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => openEditModal(habit)}
              style={({ pressed }) => [
                styles.iconActionBtn,
                {
                  backgroundColor: colors.creamMuted,
                  borderColor: colors.border,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${habit.title}`}
              hitSlop={6}
            >
              <Pencil size={15} color={colors.inkSoft} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </SoftCard>
    );
  };

  const renderWeeklyHabitCard = (habit: HabitItem) => {
    const last7 = getHabitLast7Days(habit, todayDayKey);
    const streak = computeHabitStreak(habit, todayDayKey);
    const bestStreak = computeHabitBestStreak(habit);
    const scheduledCount = last7.filter((d) => d.scheduled).length;
    const doneScheduledCount = last7.filter((d) => d.scheduled && d.done).length;
    const doneTotalCount = last7.filter((d) => d.done).length;
    const weeklyLabel =
      scheduledCount > 0 ? `${doneScheduledCount}/${scheduledCount}` : `${doneTotalCount} done`;
    const accent = habit.colorHex || CATEGORY_COLOR_MAP[habit.category];
    const categoryLabel = CATEGORY_LABEL_MAP[habit.category] ?? 'Other';
    const pillBg = hexToRgba(accent, isNight ? 0.22 : 0.14);
    const pillBorder = hexToRgba(accent, isNight ? 0.42 : 0.3);

    return (
      <SoftCard
        key={habit.id}
        lipHeight={3}
        radius={radii.lg}
        contentStyle={styles.weeklyCardContent}
      >
        <View style={styles.weeklyTopRow}>
          <View style={styles.weeklyTitleWrap}>
            <View style={[styles.weeklyAccentDot, { backgroundColor: accent }]} />
            <Text style={[styles.weeklyHabitTitle, { color: colors.ink }]} numberOfLines={1}>
              {habit.title}
            </Text>
            <View
              style={[
                styles.categoryPill,
                { backgroundColor: pillBg, borderColor: pillBorder },
              ]}
            >
              <Text
                style={[
                  styles.categoryPillText,
                  { color: isNight ? colors.ink : colors.inkSoft },
                ]}
                numberOfLines={1}
              >
                {categoryLabel}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => openEditModal(habit)}
            style={({ pressed }) => [
              styles.iconActionBtn,
              {
                backgroundColor: colors.creamMuted,
                borderColor: colors.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${habit.title}`}
            hitSlop={6}
          >
            <Pencil size={14} color={colors.inkSoft} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.weeklyGrid}>
          {last7.map((day) => {
            const dow = parseLocalDayKey(day.dayKey).getDay();
            const dayInitial = WEEKDAY_PILLS[dow]?.initial ?? '';
            const dayNum = formatDayNumber(day.dayKey);
            const isToday = day.dayKey === todayDayKey;
            const isRest = !day.scheduled && !day.done;

            return (
              <View key={day.dayKey} style={styles.weeklyDayCol}>
                <Text
                  style={[
                    styles.weeklyDayInitial,
                    { color: isToday ? colors.peach : colors.inkMuted },
                    isToday && { fontFamily: fonts.extraBold },
                  ]}
                >
                  {dayInitial}
                </Text>
                <Pressable
                  onPress={() => handleToggleHabitDay(habit, day.dayKey)}
                  style={({ pressed }) => [
                    styles.weeklyDayBox,
                    day.done
                      ? {
                          backgroundColor: accent,
                          borderColor: accent,
                          borderStyle: 'solid',
                        }
                      : isRest
                        ? {
                            backgroundColor: colors.creamDeep,
                            borderColor: colors.borderStrong,
                            borderStyle: 'dashed',
                            opacity: 0.72,
                          }
                        : {
                            backgroundColor: isToday ? colors.peachTint : colors.creamMuted,
                            borderColor: isToday ? colors.peach : colors.borderStrong,
                            borderStyle: 'solid',
                          },
                    { transform: [{ scale: pressed ? 0.92 : 1 }] },
                  ]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: day.done }}
                  accessibilityLabel={`${habit.title} on ${day.dayKey}, ${
                    day.done ? 'completed' : isRest ? 'rest day' : 'not completed'
                  }`}
                >
                  {day.done ? (
                    <Check size={16} color="#FFFFFF" strokeWidth={3} />
                  ) : (
                    <Text
                      style={[
                        styles.weeklyDayNum,
                        { color: isToday ? colors.peach : colors.inkMuted },
                      ]}
                    >
                      {dayNum}
                    </Text>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={[styles.weeklyStatsRow, { borderTopColor: colors.border }]}>
          <View style={styles.weeklyStatItem}>
            <Flame
              size={13}
              color={streak > 0 ? (isNight ? colors.honey : colors.peachDark) : colors.inkMuted}
              fill={streak > 0 ? colors.honey : 'none'}
              strokeWidth={2.2}
            />
            <Text style={[styles.weeklyStatLabel, { color: colors.inkMuted }]}>Streak</Text>
            <Text style={[styles.weeklyStatValue, { color: colors.ink }]}>{streak}d</Text>
          </View>

          <View style={[styles.weeklyStatDivider, { backgroundColor: colors.border }]} />

          <View style={styles.weeklyStatItem}>
            <Award size={13} color={colors.lavender} strokeWidth={2.2} />
            <Text style={[styles.weeklyStatLabel, { color: colors.inkMuted }]}>Best</Text>
            <Text style={[styles.weeklyStatValue, { color: colors.ink }]}>{bestStreak}d</Text>
          </View>

          <View style={[styles.weeklyStatDivider, { backgroundColor: colors.border }]} />

          <View style={styles.weeklyStatItem}>
            <Text style={[styles.weeklyStatLabel, { color: colors.inkMuted }]}>This week</Text>
            <Text style={[styles.weeklyStatValue, { color: colors.ink }]}>{weeklyLabel}</Text>
          </View>
        </View>
      </SoftCard>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <GlassBackdrop />
      {/* Floating Reward Toast Pill */}
      {toastMessage ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastAnchor,
            { top: insets.top + 66 },
            toastAnimatedStyle,
          ]}
        >
          <View
            style={[
              styles.toastPill,
              {
                backgroundColor: toastIsMilestone ? colors.honeySoft : colors.skySoft,
                borderColor: toastIsMilestone ? colors.honey : colors.sky,
                shadowColor: colors.shadowColor,
              },
            ]}
          >
            <FishIcon size={20} color={colors.sky} accent={colors.skySoft} />
            <Text
              style={[
                styles.toastText,
                {
                  color: toastIsMilestone
                    ? isNight
                      ? colors.honey
                      : '#6A420C'
                    : isNight
                      ? colors.sky
                      : colors.skyDark,
                },
              ]}
              numberOfLines={2}
            >
              {toastMessage}
            </Text>
          </View>
        </Animated.View>
      ) : null}

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            haptics.tap();
            router.back();
          }}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.creamCard,
              borderColor: colors.borderStrong,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.ink} strokeWidth={2.5} />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: colors.ink }]} numberOfLines={1}>
            Habit Tracker
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.inkMuted }]} numberOfLines={1}>
            Daily streaks & fish rewards
          </Text>
        </View>

        <TactileButton
          label="Habit"
          variant="peach"
          size="sm"
          icon={<Plus size={15} color={colors.inkInverse} strokeWidth={2.8} />}
          onPress={openCreateModal}
          accessibilityLabel="Add new habit"
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Hero Card */}
        <SoftCard
          lipHeight={4}
          radius={radii.lg}
          tint={colors.creamCard}
          borderColor={allScheduledDone ? colors.peach : colors.border}
          contentStyle={styles.heroContent}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroLeft}>
              <Text style={[styles.heroEyebrow, { color: colors.inkMuted }]}>
                TODAY&apos;S HABITS
              </Text>
              <Text style={[styles.heroCount, { color: colors.ink }]}>
                {summary.completedToday} / {summary.scheduledToday}{' '}
                <Text style={[styles.heroCountWord, { color: colors.inkSoft }]}>Done</Text>
              </Text>
            </View>

            <View
              style={[
                styles.heroStreakPill,
                {
                  backgroundColor: colors.honeySoft,
                  borderColor: isNight ? 'rgba(249, 207, 104, 0.35)' : colors.honey,
                },
              ]}
            >
              <Flame
                size={15}
                color={isNight ? colors.honey : colors.peachDark}
                fill={colors.honey}
                strokeWidth={2.3}
              />
              <View>
                <Text
                  style={[
                    styles.heroStreakLabel,
                    { color: isNight ? colors.inkSoft : '#8A5A1A' },
                  ]}
                >
                  Best Streak
                </Text>
                <Text
                  style={[
                    styles.heroStreakValue,
                    { color: isNight ? colors.honey : '#5E3A08' },
                  ]}
                >
                  {summary.bestActiveStreak}d
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.progressTrack,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.peach,
                  width: `${Math.round(progressRatio * 100)}%`,
                },
              ]}
            />
          </View>

          {pendingTodayHabitFish > 0 ? (
            <View
              style={[
                styles.pendingPill,
                {
                  backgroundColor: colors.skySoft,
                  borderColor: isNight ? 'rgba(130, 198, 240, 0.4)' : colors.sky,
                },
              ]}
            >
              <FishIcon size={15} color={colors.sky} accent={colors.skySoft} />
              <Text
                style={[
                  styles.pendingPillText,
                  { color: isNight ? colors.sky : colors.skyDark },
                ]}
              >
                Pending tomorrow: +{pendingTodayHabitFish} fish
              </Text>
            </View>
          ) : null}

          <View style={styles.heroFooterRow}>
            <FishIcon size={16} color={colors.sky} accent={colors.skySoft} />
            <Text style={[styles.heroFooterText, { color: colors.inkMuted }]}>
              Settled next day • {HABIT_DAY_MIN_REWARD}–{HABIT_DAY_MAX_REWARD} fish/day (max{' '}
              {HABIT_DAY_MAX_REWARD}) • Milestones: {MILESTONE_CAPTION}
            </Text>
          </View>
        </SoftCard>

        {/* 2-Way View Switcher */}
        {habits.length > 0 ? (
          <View
            style={[
              styles.viewSwitcherBar,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            {(['daily', 'weekly'] as const).map((mode) => {
              const active = viewMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    if (!active) {
                      haptics.select();
                      setViewMode(mode);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.viewSwitcherBtn,
                    active && {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                    },
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={mode === 'daily' ? 'Daily view' : 'Weekly view'}
                >
                  <Text
                    style={[
                      styles.viewSwitcherText,
                      { color: active ? colors.ink : colors.inkMuted },
                    ]}
                  >
                    {mode === 'daily' ? 'Daily' : 'Weekly'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Empty State */}
        {habits.length === 0 ? (
          <SoftCard
            lipHeight={4}
            radius={radii.lg}
            tint={colors.creamCard}
            borderColor={colors.border}
            contentStyle={styles.emptyContent}
          >
            <View
              style={[
                styles.emptyIconCircle,
                {
                  backgroundColor: colors.peachSoft,
                  borderColor: colors.peach,
                },
              ]}
            >
              <Sparkles size={28} color={colors.peach} strokeWidth={2.2} />
            </View>

            <Text style={[styles.emptyTitle, { color: colors.ink }]}>
              Build calm daily streaks
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.inkSoft }]}>
              Tap a starter habit to begin right away, or create your own routine.
            </Text>

            <View style={styles.starterGrid}>
              {HABIT_STARTER_SUGGESTIONS.map((item) => (
                <Pressable
                  key={item.title}
                  onPress={() => handleQuickAddStarter(item)}
                  style={({ pressed }) => [
                    styles.starterChip,
                    {
                      backgroundColor: hexToRgba(item.colorHex, isNight ? 0.18 : 0.1),
                      borderColor: hexToRgba(item.colorHex, isNight ? 0.45 : 0.35),
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Add starter habit ${item.title}`}
                >
                  <View
                    style={[styles.starterDot, { backgroundColor: item.colorHex }]}
                  />
                  <Text style={[styles.starterChipText, { color: colors.ink }]}>
                    {item.title}
                  </Text>
                  <Plus size={14} color={colors.inkSoft} strokeWidth={2.6} />
                </Pressable>
              ))}
            </View>

            <TactileButton
              label="Create Custom Habit"
              variant="peach"
              size="md"
              fullWidth
              icon={<Plus size={17} color={colors.inkInverse} strokeWidth={2.6} />}
              onPress={openCreateModal}
              style={styles.emptyCta}
            />
          </SoftCard>
        ) : viewMode === 'daily' ? (
          <View style={styles.listStack}>
            {scheduledTodayHabits.length > 0 ? (
              scheduledTodayHabits.map((habit) => renderDailyHabitCard(habit, false))
            ) : (
              <SoftCard
                lipHeight={3}
                radius={radii.lg}
                tint={colors.creamCard}
                borderColor={colors.border}
                contentStyle={styles.restBannerContent}
              >
                <Text style={[styles.restBannerTitle, { color: colors.ink }]}>
                  Rest day today
                </Text>
                <Text style={[styles.restBannerText, { color: colors.inkMuted }]}>
                  None of your habits are scheduled for today. Recharge or check one off below if you want!
                </Text>
              </SoftCard>
            )}

            {restDayHabits.length > 0 ? (
              <View style={styles.restSection}>
                <Text style={[styles.sectionEyebrow, { color: colors.inkMuted }]}>
                  REST DAYS
                </Text>
                <View style={styles.listStack}>
                  {restDayHabits.map((habit) => renderDailyHabitCard(habit, true))}
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.listStack}>
            {habits.map((habit) => renderWeeklyHabitCard(habit))}
          </View>
        )}
      </ScrollView>

      {/* Create / Edit Habit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable style={styles.modalDismissLayer} onPress={closeModal} />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: colors.borderStrong }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingHabit ? 'Edit Habit' : 'New Habit'}
              </Text>
              <Pressable
                onPress={closeModal}
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  {
                    backgroundColor: colors.creamMuted,
                    borderColor: colors.border,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Close modal"
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* Title Input */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Name</Text>
                <TextInput
                  value={draftTitle}
                  onChangeText={(text) => {
                    setDraftTitle(text);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Read 20 min"
                  placeholderTextColor={colors.inkMuted}
                  maxLength={48}
                  returnKeyType="next"
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {/* Category Chips */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Category</Text>
                <View style={styles.chipWrap}>
                  {HABIT_CATEGORIES.map((cat) => {
                    const active = draftCategory === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => handleSelectCategory(cat.id)}
                        style={({ pressed }) => [
                          styles.categoryChoiceChip,
                          {
                            backgroundColor: active
                              ? hexToRgba(cat.colorHex, isNight ? 0.3 : 0.18)
                              : colors.creamCard,
                            borderColor: active ? cat.colorHex : colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                      >
                        <View
                          style={[styles.categoryDot, { backgroundColor: cat.colorHex }]}
                        />
                        <Text
                          style={[
                            styles.categoryChoiceText,
                            { color: active ? colors.ink : colors.inkSoft },
                          ]}
                        >
                          {cat.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Frequency Selector */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Frequency</Text>
                <View
                  style={[
                    styles.freqBar,
                    { backgroundColor: colors.creamMuted, borderColor: colors.border },
                  ]}
                >
                  {FREQUENCY_OPTIONS.map((opt) => {
                    const active = draftFrequency === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => handleSelectFrequency(opt.id)}
                        style={({ pressed }) => [
                          styles.freqBarBtn,
                          active && {
                            backgroundColor: colors.creamCard,
                            borderColor: colors.borderStrong,
                          },
                          { opacity: pressed ? 0.8 : 1 },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                      >
                        <Text
                          style={[
                            styles.freqBarText,
                            { color: active ? colors.ink : colors.inkMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {draftFrequency === 'custom' ? (
                  <View style={styles.weekdayRow}>
                    {WEEKDAY_PILLS.map((day) => {
                      const active = draftCustomDays.includes(day.index);
                      return (
                        <Pressable
                          key={day.index}
                          onPress={() => handleToggleCustomDay(day.index)}
                          style={({ pressed }) => [
                            styles.weekdayPill,
                            {
                              backgroundColor: active ? draftColorHex : colors.creamCard,
                              borderColor: active ? draftColorHex : colors.borderStrong,
                              opacity: pressed ? 0.8 : 1,
                            },
                          ]}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: active }}
                          accessibilityLabel={day.short}
                        >
                          <Text
                            style={[
                              styles.weekdayPillText,
                              { color: active ? '#FFFFFF' : colors.inkSoft },
                            ]}
                          >
                            {day.initial}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>

              {/* Optional Goal / Note */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Goal / note{' '}
                  <Text style={{ color: colors.inkMuted, fontFamily: fonts.regular }}>
                    (optional)
                  </Text>
                </Text>
                <TextInput
                  value={draftGoalNote}
                  onChangeText={setDraftGoalNote}
                  placeholder="e.g. 10 pages before bed"
                  placeholderTextColor={colors.inkMuted}
                  maxLength={80}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {formError ? (
                <View
                  style={[
                    styles.errorBanner,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {formError}
                  </Text>
                </View>
              ) : null}

              {/* Modal Actions */}
              <View style={styles.modalActions}>
                {editingHabit ? (
                  <Pressable
                    onPress={handleDeleteHabit}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Delete habit"
                  >
                    <Trash2 size={18} color={colors.danger} strokeWidth={2.3} />
                  </Pressable>
                ) : null}

                <TactileButton
                  label={editingHabit ? 'Save Changes' : 'Create Habit'}
                  variant="peach"
                  size="md"
                  onPress={handleSaveHabit}
                  style={styles.saveBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  toastAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 50,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  toastText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
    letterSpacing: 0.1,
    flexShrink: 1,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.sm + 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fonts.black,
    fontSize: 21,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    marginTop: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.lg,
  },
  heroContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroLeft: {
    flex: 1,
  },
  heroEyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  heroCount: {
    fontFamily: fonts.black,
    fontSize: 28,
    marginTop: 2,
  },
  heroCountWord: {
    fontFamily: fonts.extraBold,
    fontSize: 19,
  },
  heroStreakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  heroStreakLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.3,
  },
  heroStreakValue: {
    fontFamily: fonts.black,
    fontSize: 15,
    lineHeight: 18,
  },
  progressTrack: {
    height: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  pendingPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.2,
  },
  pendingPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroFooterText: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    lineHeight: 15,
  },
  viewSwitcherBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.md,
    borderWidth: 1.5,
    gap: 4,
  },
  viewSwitcherBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewSwitcherText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  emptyContent: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: fonts.black,
    fontSize: 19,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 290,
  },
  starterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    width: '100%',
  },
  starterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  starterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  starterChipText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  emptyCta: {
    marginTop: spacing.sm,
  },
  listStack: {
    gap: spacing.md,
  },
  restCardWrap: {
    opacity: 0.72,
  },
  restSection: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  sectionEyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
    letterSpacing: 1,
    paddingHorizontal: 2,
  },
  restBannerContent: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  restBannerTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
  },
  restBannerText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  habitCardContent: {
    padding: 14,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    opacity: 0.65,
  },
  habitMain: {
    flex: 1,
    gap: 5,
  },
  habitTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 15.5,
    lineHeight: 20,
  },
  habitTitleDone: {
    textDecorationLine: 'line-through',
  },
  habitMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  categoryDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  categoryPillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  freqPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  freqPillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  habitGoalNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  habitRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.2,
  },
  streakPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weeklyCardContent: {
    padding: 14,
    gap: spacing.md,
  },
  weeklyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  weeklyTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weeklyAccentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  weeklyHabitTitle: {
    flexShrink: 1,
    fontFamily: fonts.extraBold,
    fontSize: 15,
  },
  weeklyGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  weeklyDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  weeklyDayInitial: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  weeklyDayBox: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 40,
    borderRadius: radii.sm,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weeklyDayNum: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
  weeklyStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  weeklyStatItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  weeklyStatLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  weeklyStatValue: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  weeklyStatDivider: {
    width: 1,
    height: 14,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(20, 14, 10, 0.48)',
  },
  modalDismissLayer: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    paddingHorizontal: spacing.xl,
    paddingTop: 10,
    maxHeight: '86%',
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    gap: spacing.lg,
    paddingBottom: spacing.sm,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  textInput: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChoiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  categoryChoiceText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  freqBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.md,
    borderWidth: 1.5,
    gap: 4,
  },
  freqBarBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqBarText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  weekdayPill: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 42,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  errorBanner: {
    borderWidth: 1.2,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: 2,
  },
  deleteBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md + 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
  },
});
