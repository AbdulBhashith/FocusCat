import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Moon,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  DAILY_REFLECTIONS,
  FAST_TYPE_META,
  PRAYER_META,
  getDailyReflection,
  getDaySalahCount,
  getLast7DaysSalah,
  getRandomReflection,
  getRecentFasts,
  type DailyReflection,
  type FastStatus,
  type FastType,
  type PrayerName,
  type PrayerStatus,
  type ReflectionKindFilter,
} from '@/domain/deen';
import { shiftDayKey } from '@/domain/notes';
import { useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type DeenTab = 'salah' | 'fasting' | 'saved';

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseLocalDayKey(dayKey: string): Date {
  const parts = dayKey.split('-').map(Number);
  const y = Number.isFinite(parts[0]) ? parts[0] : 1970;
  const m = Number.isFinite(parts[1]) ? parts[1] : 1;
  const d = Number.isFinite(parts[2]) ? parts[2] : 1;
  return new Date(y, m - 1, d);
}

function formatFriendlyDate(dayKey: string, todayDayKey: string): string {
  if (dayKey === todayDayKey) return 'Today';
  if (dayKey === shiftDayKey(todayDayKey, -1)) return 'Yesterday';
  const date = parseLocalDayKey(dayKey);
  return `${WEEKDAY_SHORT[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

function formatCompactDate(dayKey: string, todayDayKey: string): string {
  if (dayKey === todayDayKey) {
    const date = parseLocalDayKey(dayKey);
    return `${WEEKDAY_SHORT[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
  }
  const date = parseLocalDayKey(dayKey);
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function normalizeTabParam(raw: string | string[] | undefined): DeenTab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === 'fasting' || val === 'saved' || val === 'salah') {
    return val;
  }
  return 'salah';
}

function getFastTypeLabel(type: FastType): string {
  return FAST_TYPE_META.find((item) => item.type === type)?.label ?? 'Nafl';
}

function formatReflectionForShare(reflection: DailyReflection): string {
  const lines: string[] = [];
  if (reflection.arabic) {
    lines.push(reflection.arabic);
    lines.push('');
  }
  lines.push(`"${reflection.text}"`);
  lines.push(`— ${reflection.reference}`);
  return lines.join('\n');
}

const REFLECTION_FILTER_OPTIONS: readonly { key: ReflectionKindFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'quran', label: 'Quran' },
  { key: 'hadith', label: 'Hadith' },
];

const FAST_STATUS_OPTIONS: readonly { key: FastStatus; label: string }[] = [
  { key: 'none', label: 'Not Fasting' },
  { key: 'intention', label: 'Intention' },
  { key: 'fasted', label: 'Fasted' },
];

const REFLECTION_MAP: Record<string, DailyReflection> = DAILY_REFLECTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, DailyReflection>,
);

export default function DeenScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const { colors, isNight } = useTheme();
  const {
    todayDayKey,
    dailyReflection,
    salahByDay,
    salahStreak,
    fastingByDay,
    monthlyFastCount,
    totalFastCount,
    bookmarkedReflectionIds,
    toggleReflectionBookmark,
    setPrayerStatus,
    togglePrayerSunnah,
    setFastEntry,
  } = useLife();

  const [activeTab, setActiveTab] = useState<DeenTab>(() => normalizeTabParam(params.tab));
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayDayKey);

  // Reflection state
  const [reflectionFilter, setReflectionFilter] = useState<ReflectionKindFilter>('all');
  const [activeReflection, setActiveReflection] = useState<DailyReflection>(dailyReflection);
  const [isShuffled, setIsShuffled] = useState(false);

  // Fasting draft state (synced with selectedDayKey)
  const selectedFast = fastingByDay[selectedDayKey];
  const [draftFastType, setDraftFastType] = useState<FastType>(selectedFast?.type ?? 'nafl');
  const [noteDraft, setNoteDraft] = useState<string>(selectedFast?.note ?? '');

  // Keep initial route query tab synced if navigated with a new ?tab=
  useEffect(() => {
    if (params.tab !== undefined) {
      setActiveTab(normalizeTabParam(params.tab));
    }
  }, [params.tab]);

  // Keep reflection synced to today's pick when day changes and user hasn't shuffled
  useEffect(() => {
    if (!isShuffled) {
      setActiveReflection(
        reflectionFilter === 'all'
          ? dailyReflection
          : getDailyReflection(todayDayKey, reflectionFilter),
      );
    }
  }, [todayDayKey, dailyReflection, reflectionFilter, isShuffled]);

  // Sync fast draft inputs when switching day or when entry changes externally
  useEffect(() => {
    setDraftFastType(selectedFast?.type ?? 'nafl');
    setNoteDraft(selectedFast?.note ?? '');
  }, [selectedDayKey, selectedFast?.type, selectedFast?.note]);

  const isSelectedToday = selectedDayKey === todayDayKey;
  const canGoNext = selectedDayKey < todayDayKey;

  const selectedDayLog = salahByDay[selectedDayKey];
  const selectedSalahCount = useMemo(
    () => getDaySalahCount(selectedDayLog),
    [selectedDayLog],
  );
  const selectedSunnahCount = useMemo(() => {
    if (!selectedDayLog) return 0;
    return PRAYER_META.reduce(
      (sum, meta) => sum + (selectedDayLog[meta.name]?.sunnah ? 1 : 0),
      0,
    );
  }, [selectedDayLog]);
  const selectedQadaCount = useMemo(() => {
    if (!selectedDayLog) return 0;
    return PRAYER_META.reduce(
      (sum, meta) => sum + (selectedDayLog[meta.name]?.status === 'qada' ? 1 : 0),
      0,
    );
  }, [selectedDayLog]);

  const last7Days = useMemo(
    () => getLast7DaysSalah(salahByDay, todayDayKey),
    [salahByDay, todayDayKey],
  );

  const recentFasts = useMemo(() => getRecentFasts(fastingByDay, 12), [fastingByDay]);

  const bookmarkedReflections = useMemo(
    () =>
      bookmarkedReflectionIds
        .map((id) => REFLECTION_MAP[id])
        .filter((item): item is DailyReflection => Boolean(item)),
    [bookmarkedReflectionIds],
  );

  const isCurrentBookmarked = bookmarkedReflectionIds.includes(activeReflection.id);
  const salahProgress = selectedSalahCount / 5;

  const handleSelectReflectionFilter = (nextFilter: ReflectionKindFilter) => {
    haptics.select();
    setReflectionFilter(nextFilter);
    setIsShuffled(false);
    setActiveReflection(
      nextFilter === 'all' ? dailyReflection : getDailyReflection(todayDayKey, nextFilter),
    );
  };

  const handleShuffleReflection = () => {
    haptics.tap();
    setIsShuffled(true);
    setActiveReflection((prev) => getRandomReflection(prev.id, reflectionFilter));
  };

  const handleShareReflection = async (reflection: DailyReflection) => {
    haptics.tap();
    try {
      await Share.share({
        message: formatReflectionForShare(reflection),
      });
    } catch {
      // User dismissed or share unavailable
    }
  };

  const handleToggleBookmark = (reflectionId: string) => {
    haptics.select();
    toggleReflectionBookmark(reflectionId);
  };

  const handleStepDay = (delta: number) => {
    const next = shiftDayKey(selectedDayKey, delta);
    if (next > todayDayKey) return;
    haptics.select();
    setSelectedDayKey(next);
  };

  const handleJumpToday = () => {
    if (isSelectedToday) return;
    haptics.select();
    setSelectedDayKey(todayDayKey);
  };

  const handleTogglePrayerMain = (prayer: PrayerName, currentStatus: PrayerStatus) => {
    if (currentStatus === 'prayed') {
      haptics.tap();
      setPrayerStatus(selectedDayKey, prayer, 'pending');
    } else {
      haptics.success();
      setPrayerStatus(selectedDayKey, prayer, 'prayed');
    }
  };

  const handleSetPrayerChip = (
    prayer: PrayerName,
    currentStatus: PrayerStatus,
    target: Exclude<PrayerStatus, 'pending'>,
  ) => {
    const next: PrayerStatus = currentStatus === target ? 'pending' : target;
    if (next === 'prayed') {
      haptics.success();
    } else {
      haptics.select();
    }
    setPrayerStatus(selectedDayKey, prayer, next);
  };

  const handleToggleSunnah = (prayer: PrayerName) => {
    haptics.select();
    togglePrayerSunnah(selectedDayKey, prayer);
  };

  const handleSelectFastStatus = (status: FastStatus) => {
    if (status === 'fasted') {
      haptics.success();
    } else {
      haptics.select();
    }
    if (status === 'none') {
      setFastEntry(selectedDayKey, { status: 'none' });
      return;
    }
    setFastEntry(selectedDayKey, {
      status,
      type: draftFastType,
      note: noteDraft,
    });
  };

  const handleSelectFastType = (type: FastType) => {
    haptics.select();
    setDraftFastType(type);
    if (selectedFast && selectedFast.status !== 'none') {
      setFastEntry(selectedDayKey, { type });
    }
  };

  const handleSaveFastNote = () => {
    if (!selectedFast || selectedFast.status === 'none') return;
    const trimmed = noteDraft.trim();
    if (trimmed === (selectedFast.note ?? '')) return;
    haptics.tap();
    setFastEntry(selectedDayKey, { note: trimmed });
  };

  const currentFastStatus: FastStatus = selectedFast?.status ?? 'none';
  const noteIsDirty =
    currentFastStatus !== 'none' && noteDraft.trim() !== (selectedFast?.note ?? '');

  const getPrayerDotColor = (status: PrayerStatus | undefined) => {
    if (status === 'prayed') return colors.sage;
    if (status === 'late') return colors.honey;
    if (status === 'qada') return colors.lavender;
    return isNight ? '#443731' : colors.borderStrong;
  };

  const renderDateSwitcher = () => (
    <View
      style={[
        styles.dateSwitcher,
        {
          backgroundColor: colors.creamCard,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        onPress={() => handleStepDay(-1)}
        style={({ pressed }) => [
          styles.dateArrowBtn,
          {
            backgroundColor: colors.creamMuted,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Previous day"
      >
        <ChevronLeft size={16} color={colors.ink} strokeWidth={2.6} />
        <Text style={[styles.dateArrowText, { color: colors.ink }]}>Prev</Text>
      </Pressable>

      <Pressable
        onPress={handleJumpToday}
        disabled={isSelectedToday}
        style={styles.dateCenterBtn}
        accessibilityRole="button"
        accessibilityLabel={
          isSelectedToday ? 'Today' : `Jump back to today from ${selectedDayKey}`
        }
      >
        <View style={styles.dateCenterRow}>
          <Calendar size={13} color={colors.sageDark} strokeWidth={2.4} />
          <Text style={[styles.datePrimaryText, { color: colors.ink }]}>
            {formatFriendlyDate(selectedDayKey, todayDayKey)}
          </Text>
        </View>
        <Text style={[styles.dateSecondaryText, { color: colors.inkMuted }]}>
          {isSelectedToday
            ? formatCompactDate(selectedDayKey, todayDayKey)
            : `${formatCompactDate(selectedDayKey, todayDayKey)} • Tap for today`}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => handleStepDay(1)}
        disabled={!canGoNext}
        style={({ pressed }) => [
          styles.dateArrowBtn,
          {
            backgroundColor: colors.creamMuted,
            opacity: !canGoNext ? 0.42 : pressed ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Next day"
      >
        <Text style={[styles.dateArrowText, { color: colors.ink }]}>Next</Text>
        <ChevronRight size={16} color={colors.ink} strokeWidth={2.6} />
      </Pressable>
    </View>
  );

  const renderReflectionBadge = (reflection: DailyReflection) => {
    const isQuran = reflection.kind === 'quran';
    const bg = isQuran ? colors.sageSoft : colors.lavenderSoft;
    const fg = isQuran ? colors.sageDark : colors.lavenderDark;
    return (
      <View style={[styles.kindBadge, { backgroundColor: bg }]}>
        {isQuran ? (
          <BookOpen size={12} color={fg} strokeWidth={2.5} />
        ) : (
          <Sparkles size={12} color={fg} strokeWidth={2.5} />
        )}
        <Text style={[styles.kindBadgeText, { color: fg }]}>
          {isQuran ? 'Quran Verse' : 'Hadith'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.cream }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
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
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={21} color={colors.ink} strokeWidth={2.6} />
          </Pressable>

          <View style={styles.headerTextWrap}>
            <Text style={[styles.headerTitle, { color: colors.ink }]} numberOfLines={1}>
              Daily Deen
            </Text>
            <Text
              style={[styles.headerSubtitle, { color: colors.inkMuted }]}
              numberOfLines={1}
            >
              Salah • Fasting • Reflection
            </Text>
          </View>

          <View
            style={[
              styles.streakPill,
              {
                backgroundColor: salahStreak > 0 ? colors.honeySoft : colors.creamMuted,
                borderColor: salahStreak > 0 ? colors.honey : colors.border,
              },
            ]}
          >
            <Flame
              size={14}
              color={salahStreak > 0 ? colors.honeyDark : colors.inkMuted}
              fill={salahStreak > 0 ? colors.honey : 'transparent'}
              strokeWidth={2.4}
            />
            <Text
              style={[
                styles.streakPillText,
                { color: salahStreak > 0 ? (isNight ? colors.honey : '#7A5408') : colors.inkSoft },
              ]}
            >
              {salahStreak > 0 ? `${salahStreak}d` : 'Today'}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.xxxl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Prominent Daily Quran Verse / Hadith Card */}
          <View style={styles.reflectionSection}>
            <View style={styles.filterRow}>
              <View style={styles.filterPills}>
                {REFLECTION_FILTER_OPTIONS.map((opt) => {
                  const selected = reflectionFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => handleSelectReflectionFilter(opt.key)}
                      style={({ pressed }) => [
                        styles.filterPill,
                        {
                          backgroundColor: selected ? colors.ink : colors.creamCard,
                          borderColor: selected ? colors.ink : colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          { color: selected ? colors.cream : colors.inkSoft },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.pickCaption, { color: colors.inkMuted }]}>
                {isShuffled ? 'Random pick' : "Today's pick"}
              </Text>
            </View>

            <SoftCard
              tint={colors.creamCard}
              borderColor={
                activeReflection.kind === 'quran' ? colors.sage : colors.lavender
              }
              lipColor={
                activeReflection.kind === 'quran'
                  ? isNight
                    ? '#1C3023'
                    : '#CFE7D5'
                  : isNight
                    ? '#29203A'
                    : '#DCD2F0'
              }
              lipHeight={4}
              contentStyle={styles.reflectionCardContent}
            >
              <View style={styles.reflectionMetaRow}>
                {renderReflectionBadge(activeReflection)}
                <View
                  style={[
                    styles.themeChip,
                    { backgroundColor: colors.creamMuted, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.themeChipText, { color: colors.inkSoft }]}>
                    {activeReflection.theme}
                  </Text>
                </View>
              </View>

              {activeReflection.arabic ? (
                <Text style={[styles.arabicText, { color: colors.ink }]}>
                  {activeReflection.arabic}
                </Text>
              ) : null}

              <Text style={[styles.reflectionQuote, { color: colors.ink }]}>
                “{activeReflection.text}”
              </Text>

              <Text style={[styles.reflectionReference, { color: colors.inkSoft }]}>
                — {activeReflection.reference}
              </Text>

              <View
                style={[
                  styles.reflectionActions,
                  { borderTopColor: colors.border },
                ]}
              >
                <Pressable
                  onPress={handleShuffleReflection}
                  style={({ pressed }) => [
                    styles.reflectionActionBtn,
                    {
                      backgroundColor: colors.peachSoft,
                      borderColor: colors.border,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Shuffle reflection"
                >
                  <Shuffle size={14} color={colors.peachDark} strokeWidth={2.5} />
                  <Text
                    style={[
                      styles.reflectionActionText,
                      { color: isNight ? colors.peach : colors.peachDark },
                    ]}
                  >
                    Shuffle
                  </Text>
                </Pressable>

                <View style={styles.reflectionIconActions}>
                  <Pressable
                    onPress={() => handleToggleBookmark(activeReflection.id)}
                    style={({ pressed }) => [
                      styles.iconPillBtn,
                      {
                        backgroundColor: isCurrentBookmarked
                          ? colors.honeySoft
                          : colors.creamMuted,
                        borderColor: isCurrentBookmarked ? colors.honey : colors.border,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isCurrentBookmarked ? 'Remove bookmark' : 'Bookmark reflection'
                    }
                  >
                    <Bookmark
                      size={15}
                      color={
                        isCurrentBookmarked ? colors.honeyDark : colors.inkSoft
                      }
                      fill={isCurrentBookmarked ? colors.honey : 'transparent'}
                      strokeWidth={2.4}
                    />
                  </Pressable>

                  <Pressable
                    onPress={() => handleShareReflection(activeReflection)}
                    style={({ pressed }) => [
                      styles.iconPillBtn,
                      {
                        backgroundColor: colors.creamMuted,
                        borderColor: colors.border,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Share reflection"
                  >
                    <Share2 size={15} color={colors.inkSoft} strokeWidth={2.4} />
                  </Pressable>
                </View>
              </View>
            </SoftCard>
          </View>

          {/* Segmented Section Switcher */}
          <View
            style={[
              styles.segmentedBar,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            {(
              [
                { key: 'salah', label: `Salah (${selectedSalahCount}/5)` },
                { key: 'fasting', label: 'Fasting' },
                { key: 'saved', label: `Saved (${bookmarkedReflections.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => {
                    haptics.select();
                    setActiveTab(tab.key);
                  }}
                  style={[
                    styles.segmentBtn,
                    active && {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? colors.ink : colors.inkMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* ================= SALAH SECTION ================= */}
          {activeTab === 'salah' ? (
            <View style={styles.sectionStack}>
              {renderDateSwitcher()}

              {/* Progress Card */}
              <SoftCard
                tint={selectedSalahCount === 5 ? colors.sageSoft : colors.creamCard}
                borderColor={selectedSalahCount === 5 ? colors.sage : colors.border}
                lipColor={
                  selectedSalahCount === 5
                    ? isNight
                      ? '#1C3023'
                      : '#BFE0C8'
                    : colors.lipNeutral
                }
                contentStyle={styles.progressCardContent}
              >
                <View style={styles.progressTopRow}>
                  <View style={styles.progressTitleWrap}>
                    <Text style={[styles.progressCount, { color: colors.ink }]}>
                      {selectedSalahCount} / 5 Prayers
                    </Text>
                    <Text style={[styles.progressSubtitle, { color: colors.inkSoft }]}>
                      {selectedSalahCount === 5
                        ? 'All 5 completed — Alhamdulillah!'
                        : selectedSalahCount === 0
                          ? 'Begin gently with your next prayer.'
                          : `Keep going, ${5 - selectedSalahCount} remaining${
                              isSelectedToday ? ' today' : ''
                            }.`}
                    </Text>
                  </View>

                  <View style={styles.progressBadgesCol}>
                    {selectedSunnahCount > 0 ? (
                      <View
                        style={[
                          styles.miniStatBadge,
                          { backgroundColor: colors.honeySoft, borderColor: colors.honey },
                        ]}
                      >
                        <Star
                          size={11}
                          color={colors.honeyDark}
                          fill={colors.honey}
                          strokeWidth={2.4}
                        />
                        <Text
                          style={[
                            styles.miniStatText,
                            { color: isNight ? colors.honey : '#7A5408' },
                          ]}
                        >
                          {selectedSunnahCount} Sunnah
                        </Text>
                      </View>
                    ) : null}
                    {selectedQadaCount > 0 ? (
                      <View
                        style={[
                          styles.miniStatBadge,
                          {
                            backgroundColor: colors.lavenderSoft,
                            borderColor: colors.lavender,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.miniStatText,
                            { color: colors.lavenderDark },
                          ]}
                        >
                          {selectedQadaCount} Qada
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: isNight ? '#332A26' : colors.creamMuted },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(selectedSalahCount > 0 ? 6 : 0, salahProgress * 100)}%`,
                        backgroundColor: colors.sage,
                      },
                    ]}
                  />
                </View>
              </SoftCard>

              {/* 7-Day Consistency Strip */}
              <SoftCard
                tint={colors.creamCard}
                lipHeight={3}
                contentStyle={styles.weekCardContent}
              >
                <View style={styles.weekHeaderRow}>
                  <Text style={[styles.weekTitle, { color: colors.ink }]}>
                    Last 7 Days
                  </Text>
                  <Text style={[styles.weekMeta, { color: colors.inkMuted }]}>
                    {salahStreak > 0
                      ? `${salahStreak}-day streak`
                      : 'Tap a day to view or log'}
                  </Text>
                </View>

                <View style={styles.weekGrid}>
                  {last7Days.map((day) => {
                    const dateObj = parseLocalDayKey(day.dayKey);
                    const isSelected = day.dayKey === selectedDayKey;
                    const isToday = day.dayKey === todayDayKey;
                    const isComplete = day.count === 5;
                    return (
                      <Pressable
                        key={day.dayKey}
                        onPress={() => {
                          haptics.select();
                          setSelectedDayKey(day.dayKey);
                        }}
                        style={({ pressed }) => [
                          styles.weekDayCol,
                          {
                            backgroundColor: isSelected
                              ? isComplete
                                ? colors.sageSoft
                                : colors.peachSoft
                              : isComplete
                                ? colors.sageSoft
                                : colors.creamMuted,
                            borderColor: isSelected
                              ? isComplete
                                ? colors.sageDark
                                : colors.peach
                              : isToday
                                ? colors.borderStrong
                                : 'transparent',
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${day.dayKey}, ${day.count} of 5 prayers`}
                      >
                        <Text
                          style={[
                            styles.weekDayInitial,
                            { color: isSelected ? colors.ink : colors.inkSoft },
                          ]}
                        >
                          {WEEKDAY_INITIALS[dateObj.getDay()]}
                        </Text>
                        <View style={styles.weekDotsCol}>
                          {PRAYER_META.map((meta) => (
                            <View
                              key={meta.name}
                              style={[
                                styles.weekDot,
                                {
                                  backgroundColor: getPrayerDotColor(
                                    day.log[meta.name]?.status,
                                  ),
                                },
                              ]}
                            />
                          ))}
                        </View>
                        <Text
                          style={[
                            styles.weekFraction,
                            {
                              color: isComplete
                                ? colors.sageDark
                                : isSelected
                                  ? colors.ink
                                  : colors.inkMuted,
                            },
                          ]}
                        >
                          {day.count}/5
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </SoftCard>

              {/* 5 Prayer Tactile Cards */}
              <View style={styles.prayerList}>
                {PRAYER_META.map((meta) => {
                  const entry = selectedDayLog?.[meta.name];
                  const status: PrayerStatus = entry?.status ?? 'pending';
                  const hasSunnah = Boolean(entry?.sunnah);

                  const cardTint =
                    status === 'prayed'
                      ? colors.sageSoft
                      : status === 'late'
                        ? colors.honeySoft
                        : status === 'qada'
                          ? colors.lavenderSoft
                          : colors.creamCard;
                  const cardBorder =
                    status === 'prayed'
                      ? colors.sage
                      : status === 'late'
                        ? colors.honey
                        : status === 'qada'
                          ? colors.lavender
                          : colors.border;
                  const cardLip =
                    status === 'prayed'
                      ? isNight
                        ? '#1C3023'
                        : '#C4E3CC'
                      : status === 'late'
                        ? isNight
                          ? '#2F2513'
                          : '#EBCE85'
                        : status === 'qada'
                          ? isNight
                            ? '#271E38'
                            : '#D8CDF0'
                          : colors.lipNeutral;

                  return (
                    <SoftCard
                      key={meta.name}
                      tint={cardTint}
                      borderColor={cardBorder}
                      lipColor={cardLip}
                      lipHeight={3}
                      radius={radii.md + 4}
                      contentStyle={styles.prayerCardContent}
                    >
                      <Pressable
                        onPress={() => handleTogglePrayerMain(meta.name, status)}
                        style={({ pressed }) => [
                          styles.prayerMainRow,
                          { opacity: pressed ? 0.78 : 1 },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${meta.label} prayer, currently ${status}. Tap to toggle prayed.`}
                      >
                        <View
                          style={[
                            styles.prayerCheckCircle,
                            {
                              backgroundColor:
                                status === 'prayed'
                                  ? colors.sage
                                  : status === 'late'
                                    ? colors.honey
                                    : status === 'qada'
                                      ? colors.lavender
                                      : 'transparent',
                              borderColor:
                                status === 'pending'
                                  ? colors.borderStrong
                                  : 'transparent',
                            },
                          ]}
                        >
                          {status === 'prayed' ? (
                            <Check size={16} color="#FFFFFF" strokeWidth={3} />
                          ) : status === 'late' ? (
                            <Clock size={14} color="#3A2B24" strokeWidth={2.7} />
                          ) : status === 'qada' ? (
                            <RotateCcw size={14} color="#FFFFFF" strokeWidth={2.7} />
                          ) : null}
                        </View>

                        <View style={styles.prayerTitleBlock}>
                          <View style={styles.prayerNameRow}>
                            <Text style={[styles.prayerLabel, { color: colors.ink }]}>
                              {meta.label}
                            </Text>
                            <Text
                              style={[styles.prayerArabic, { color: colors.inkSoft }]}
                            >
                              {meta.arabic}
                            </Text>
                          </View>
                          <Text style={[styles.prayerHint, { color: colors.inkMuted }]}>
                            {meta.hint}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.prayerStateBadge,
                            {
                              backgroundColor:
                                status === 'pending'
                                  ? colors.creamMuted
                                  : isNight
                                    ? 'rgba(0,0,0,0.28)'
                                    : 'rgba(255,255,255,0.75)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.prayerStateText,
                              {
                                color:
                                  status === 'prayed'
                                    ? colors.sageDark
                                    : status === 'late'
                                      ? isNight
                                        ? colors.honey
                                        : '#7A5408'
                                      : status === 'qada'
                                        ? colors.lavenderDark
                                        : colors.inkMuted,
                              },
                            ]}
                          >
                            {status === 'prayed'
                              ? 'Prayed'
                              : status === 'late'
                                ? 'Late'
                                : status === 'qada'
                                  ? 'Qada'
                                  : 'Pending'}
                          </Text>
                        </View>
                      </Pressable>

                      {/* Status & Sunnah Chip Row */}
                      <View style={styles.prayerChipsRow}>
                        <View style={styles.prayerStatusChips}>
                          {(
                            [
                              {
                                key: 'prayed',
                                label: 'Prayed',
                                activeBg: colors.sage,
                                activeText: '#FFFFFF',
                              },
                              {
                                key: 'late',
                                label: 'Late',
                                activeBg: colors.honey,
                                activeText: '#3A2B24',
                              },
                              {
                                key: 'qada',
                                label: 'Qada',
                                activeBg: colors.lavender,
                                activeText: '#FFFFFF',
                              },
                            ] as const
                          ).map((chip) => {
                            const selected = status === chip.key;
                            return (
                              <Pressable
                                key={chip.key}
                                onPress={() =>
                                  handleSetPrayerChip(meta.name, status, chip.key)
                                }
                                style={({ pressed }) => [
                                  styles.statusChip,
                                  {
                                    backgroundColor: selected
                                      ? chip.activeBg
                                      : isNight
                                        ? 'rgba(255,255,255,0.06)'
                                        : 'rgba(255,255,255,0.72)',
                                    borderColor: selected
                                      ? chip.activeBg
                                      : colors.borderStrong,
                                    opacity: pressed ? 0.78 : 1,
                                  },
                                ]}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                              >
                                <Text
                                  style={[
                                    styles.statusChipText,
                                    {
                                      color: selected ? chip.activeText : colors.inkSoft,
                                    },
                                  ]}
                                >
                                  {chip.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>

                        <Pressable
                          onPress={() => handleToggleSunnah(meta.name)}
                          style={({ pressed }) => [
                            styles.sunnahChip,
                            {
                              backgroundColor: hasSunnah
                                ? colors.honeySoft
                                : isNight
                                  ? 'rgba(255,255,255,0.06)'
                                  : 'rgba(255,255,255,0.72)',
                              borderColor: hasSunnah
                                ? colors.honey
                                : colors.borderStrong,
                              opacity: pressed ? 0.78 : 1,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: hasSunnah }}
                          accessibilityLabel={`Toggle Sunnah for ${meta.label}`}
                        >
                          <Star
                            size={12}
                            color={hasSunnah ? colors.honeyDark : colors.inkMuted}
                            fill={hasSunnah ? colors.honey : 'transparent'}
                            strokeWidth={2.4}
                          />
                          <Text
                            style={[
                              styles.sunnahChipText,
                              {
                                color: hasSunnah
                                  ? isNight
                                    ? colors.honey
                                    : '#7A5408'
                                  : colors.inkSoft,
                              },
                            ]}
                          >
                            Sunnah
                          </Text>
                        </Pressable>
                      </View>
                    </SoftCard>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* ================= FASTING SECTION ================= */}
          {activeTab === 'fasting' ? (
            <View style={styles.sectionStack}>
              {/* Summary Pills */}
              <View style={styles.fastSummaryRow}>
                <SoftCard
                  style={styles.flex}
                  tint={colors.sageSoft}
                  borderColor={colors.sage}
                  lipColor={isNight ? '#1C3023' : '#C4E3CC'}
                  lipHeight={3}
                  radius={radii.md + 4}
                  contentStyle={styles.fastSummaryCard}
                >
                  <Text style={[styles.fastSummaryValue, { color: colors.ink }]}>
                    {monthlyFastCount}
                  </Text>
                  <Text style={[styles.fastSummaryLabel, { color: colors.sageDark }]}>
                    This Month
                  </Text>
                </SoftCard>

                <SoftCard
                  style={styles.flex}
                  tint={colors.lavenderSoft}
                  borderColor={colors.lavender}
                  lipColor={isNight ? '#271E38' : '#D8CDF0'}
                  lipHeight={3}
                  radius={radii.md + 4}
                  contentStyle={styles.fastSummaryCard}
                >
                  <Text style={[styles.fastSummaryValue, { color: colors.ink }]}>
                    {totalFastCount}
                  </Text>
                  <Text style={[styles.fastSummaryLabel, { color: colors.lavenderDark }]}>
                    Total Fasts
                  </Text>
                </SoftCard>
              </View>

              {renderDateSwitcher()}

              {/* Selected Day's Fast Card */}
              <SoftCard
                tint={colors.creamCard}
                borderColor={
                  currentFastStatus === 'fasted'
                    ? colors.sage
                    : currentFastStatus === 'intention'
                      ? colors.honey
                      : colors.border
                }
                contentStyle={styles.fastEditorContent}
              >
                <View style={styles.fastEditorHeader}>
                  <View style={styles.fastTitleRow}>
                    <Moon
                      size={17}
                      color={
                        currentFastStatus === 'fasted'
                          ? colors.sageDark
                          : currentFastStatus === 'intention'
                            ? colors.honeyDark
                            : colors.inkSoft
                      }
                      strokeWidth={2.4}
                    />
                    <Text style={[styles.fastEditorTitle, { color: colors.ink }]}>
                      {isSelectedToday
                        ? "Today's Fast"
                        : `Fast • ${formatFriendlyDate(selectedDayKey, todayDayKey)}`}
                    </Text>
                  </View>

                  {currentFastStatus !== 'none' ? (
                    <View
                      style={[
                        styles.fastStatusBadge,
                        {
                          backgroundColor:
                            currentFastStatus === 'fasted'
                              ? colors.sageSoft
                              : colors.honeySoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fastStatusBadgeText,
                          {
                            color:
                              currentFastStatus === 'fasted'
                                ? colors.sageDark
                                : isNight
                                  ? colors.honey
                                  : '#7A5408',
                          },
                        ]}
                      >
                        {currentFastStatus === 'fasted' ? 'Fasted' : 'Intention'}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Status Selector Pills */}
                <Text style={[styles.fieldLabel, { color: colors.inkMuted }]}>
                  STATUS
                </Text>
                <View style={styles.fastStatusRow}>
                  {FAST_STATUS_OPTIONS.map((opt) => {
                    const selected = currentFastStatus === opt.key;
                    const activeBg =
                      opt.key === 'fasted'
                        ? colors.sage
                        : opt.key === 'intention'
                          ? colors.honey
                          : colors.ink;
                    const activeText =
                      opt.key === 'intention'
                        ? '#3A2B24'
                        : opt.key === 'none'
                          ? colors.cream
                          : '#FFFFFF';
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => handleSelectFastStatus(opt.key)}
                        style={({ pressed }) => [
                          styles.fastStatusPill,
                          {
                            backgroundColor: selected ? activeBg : colors.creamMuted,
                            borderColor: selected ? activeBg : colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text
                          style={[
                            styles.fastStatusPillText,
                            { color: selected ? activeText : colors.inkSoft },
                          ]}
                          numberOfLines={1}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Fast Type Chips */}
                <Text style={[styles.fieldLabel, { color: colors.inkMuted }]}>
                  FAST TYPE
                </Text>
                <View style={styles.fastTypeWrap}>
                  {FAST_TYPE_META.map((meta) => {
                    const selected = draftFastType === meta.type;
                    return (
                      <Pressable
                        key={meta.type}
                        onPress={() => handleSelectFastType(meta.type)}
                        style={({ pressed }) => [
                          styles.fastTypeChip,
                          {
                            backgroundColor: selected
                              ? colors.lavenderSoft
                              : colors.creamMuted,
                            borderColor: selected ? colors.lavender : colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text
                          style={[
                            styles.fastTypeChipText,
                            { color: selected ? colors.lavenderDark : colors.inkSoft },
                          ]}
                        >
                          {meta.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Optional Note */}
                <Text style={[styles.fieldLabel, { color: colors.inkMuted }]}>
                  REFLECTION NOTE (OPTIONAL)
                </Text>
                <TextInput
                  value={noteDraft}
                  onChangeText={setNoteDraft}
                  onBlur={handleSaveFastNote}
                  placeholder="e.g. Felt energized, made dua before Maghrib"
                  placeholderTextColor={colors.inkMuted}
                  multiline
                  maxLength={220}
                  style={[
                    styles.fastNoteInput,
                    {
                      backgroundColor: colors.creamMuted,
                      borderColor: colors.border,
                      color: colors.ink,
                    },
                  ]}
                />

                {noteIsDirty ? (
                  <TactileButton
                    label="Save Note"
                    variant="sage"
                    size="sm"
                    onPress={handleSaveFastNote}
                    style={styles.saveNoteBtn}
                  />
                ) : currentFastStatus === 'none' && noteDraft.trim().length > 0 ? (
                  <Text style={[styles.noteHintText, { color: colors.inkMuted }]}>
                    Choose Intention or Fasted above to save this note.
                  </Text>
                ) : null}
              </SoftCard>

              {/* Recent Fasts Log */}
              <View style={styles.recentSection}>
                <View style={styles.recentHeaderRow}>
                  <Text style={[styles.recentHeading, { color: colors.ink }]}>
                    Recent Fasts
                  </Text>
                  <Text style={[styles.recentCount, { color: colors.inkMuted }]}>
                    {recentFasts.length} logged
                  </Text>
                </View>

                {recentFasts.length === 0 ? (
                  <SoftCard
                    tint={colors.creamCard}
                    lipHeight={3}
                    contentStyle={styles.emptyCardContent}
                  >
                    <Moon size={26} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                      No fasts logged yet
                    </Text>
                    <Text style={[styles.emptyBody, { color: colors.inkMuted }]}>
                      Track Ramadan, Mon/Thu, White Days, Qada, or voluntary Nafl fasts
                      at your own pace.
                    </Text>
                  </SoftCard>
                ) : (
                  <View style={styles.recentList}>
                    {recentFasts.map((entry) => {
                      const isFasted = entry.status === 'fasted';
                      const isViewing = entry.dayKey === selectedDayKey;
                      return (
                        <Pressable
                          key={entry.dayKey}
                          onPress={() => {
                            haptics.select();
                            setSelectedDayKey(entry.dayKey);
                          }}
                          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                        >
                          <SoftCard
                            tint={colors.creamCard}
                            borderColor={isViewing ? colors.peach : colors.border}
                            lipHeight={3}
                            radius={radii.md + 2}
                            contentStyle={styles.recentItemContent}
                          >
                            <View style={styles.recentItemTop}>
                              <View style={styles.recentItemLeft}>
                                <Text
                                  style={[styles.recentItemDate, { color: colors.ink }]}
                                >
                                  {formatFriendlyDate(entry.dayKey, todayDayKey)}
                                </Text>
                                <Text
                                  style={[
                                    styles.recentItemFullDate,
                                    { color: colors.inkMuted },
                                  ]}
                                >
                                  {entry.dayKey}
                                </Text>
                              </View>

                              <View style={styles.recentBadgesRow}>
                                <View
                                  style={[
                                    styles.recentTypePill,
                                    {
                                      backgroundColor: colors.lavenderSoft,
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.recentTypeText,
                                      { color: colors.lavenderDark },
                                    ]}
                                  >
                                    {getFastTypeLabel(entry.type)}
                                  </Text>
                                </View>

                                <View
                                  style={[
                                    styles.recentStatusPill,
                                    {
                                      backgroundColor: isFasted
                                        ? colors.sageSoft
                                        : colors.honeySoft,
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.recentStatusText,
                                      {
                                        color: isFasted
                                          ? colors.sageDark
                                          : isNight
                                            ? colors.honey
                                            : '#7A5408',
                                      },
                                    ]}
                                  >
                                    {isFasted ? 'Fasted' : 'Intention'}
                                  </Text>
                                </View>
                              </View>
                            </View>

                            {entry.note ? (
                              <Text
                                style={[styles.recentNote, { color: colors.inkSoft }]}
                              >
                                {entry.note}
                              </Text>
                            ) : null}
                          </SoftCard>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          ) : null}

          {/* ================= SAVED BOOKMARKS SECTION ================= */}
          {activeTab === 'saved' ? (
            <View style={styles.sectionStack}>
              {bookmarkedReflections.length === 0 ? (
                <SoftCard
                  tint={colors.creamCard}
                  lipHeight={3}
                  contentStyle={styles.emptyCardContent}
                >
                  <Bookmark size={28} color={colors.inkMuted} strokeWidth={2} />
                  <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                    No saved reflections yet
                  </Text>
                  <Text style={[styles.emptyBody, { color: colors.inkMuted }]}>
                    Tap the bookmark icon on any Quran verse or Hadith above to keep
                    your favorites close.
                  </Text>
                  <TactileButton
                    label="Shuffle a Reflection"
                    variant="lavender"
                    size="sm"
                    icon={<Shuffle size={14} color="#FFFFFF" strokeWidth={2.5} />}
                    onPress={handleShuffleReflection}
                    style={styles.emptyActionBtn}
                  />
                </SoftCard>
              ) : (
                bookmarkedReflections.map((item) => (
                  <SoftCard
                    key={item.id}
                    tint={colors.creamCard}
                    borderColor={
                      item.kind === 'quran' ? colors.sage : colors.lavender
                    }
                    lipColor={
                      item.kind === 'quran'
                        ? isNight
                          ? '#1C3023'
                          : '#CFE7D5'
                        : isNight
                          ? '#29203A'
                          : '#DCD2F0'
                    }
                    lipHeight={3}
                    contentStyle={styles.savedCardContent}
                  >
                    <View style={styles.reflectionMetaRow}>
                      {renderReflectionBadge(item)}
                      <View
                        style={[
                          styles.themeChip,
                          {
                            backgroundColor: colors.creamMuted,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.themeChipText, { color: colors.inkSoft }]}>
                          {item.theme}
                        </Text>
                      </View>
                    </View>

                    {item.arabic ? (
                      <Text style={[styles.savedArabicText, { color: colors.ink }]}>
                        {item.arabic}
                      </Text>
                    ) : null}

                    <Text style={[styles.savedQuote, { color: colors.ink }]}>
                      “{item.text}”
                    </Text>

                    <Text
                      style={[styles.savedReference, { color: colors.inkSoft }]}
                    >
                      — {item.reference}
                    </Text>

                    <View
                      style={[
                        styles.savedFooterRow,
                        { borderTopColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => handleToggleBookmark(item.id)}
                        style={({ pressed }) => [
                          styles.savedActionPill,
                          {
                            backgroundColor: colors.honeySoft,
                            borderColor: colors.honey,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Remove bookmark"
                      >
                        <Bookmark
                          size={13}
                          color={colors.honeyDark}
                          fill={colors.honey}
                          strokeWidth={2.4}
                        />
                        <Text
                          style={[
                            styles.savedActionText,
                            { color: isNight ? colors.honey : '#7A5408' },
                          ]}
                        >
                          Saved
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => handleShareReflection(item)}
                        style={({ pressed }) => [
                          styles.savedActionPill,
                          {
                            backgroundColor: colors.creamMuted,
                            borderColor: colors.border,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Share saved reflection"
                      >
                        <Share2 size={13} color={colors.inkSoft} strokeWidth={2.4} />
                        <Text
                          style={[styles.savedActionText, { color: colors.inkSoft }]}
                        >
                          Share
                        </Text>
                      </Pressable>
                    </View>
                  </SoftCard>
                ))
              )}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
    lineHeight: 26,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 1,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  streakPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.lg,
  },

  // Reflection Card
  reflectionSection: {
    gap: spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  filterPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  filterPillText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  pickCaption: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  reflectionCardContent: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  reflectionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kindBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  kindBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  themeChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  themeChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  arabicText: {
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 36,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 4,
  },
  reflectionQuote: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
  reflectionReference: {
    fontFamily: fonts.bold,
    fontSize: 12,
    textAlign: 'center',
  },
  reflectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm + 2,
    marginTop: 2,
    borderTopWidth: 1,
  },
  reflectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  reflectionActionText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  reflectionIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconPillBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Segmented Switcher
  segmentedBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },

  sectionStack: {
    gap: spacing.md + 2,
  },

  // Date Switcher
  dateSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    gap: 6,
  },
  dateArrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  dateArrowText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  dateCenterBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dateCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  datePrimaryText: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  dateSecondaryText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    marginTop: 1,
  },

  // Salah Progress Card
  progressCardContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  progressTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressTitleWrap: {
    flex: 1,
  },
  progressCount: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  progressSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    marginTop: 2,
  },
  progressBadgesCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  miniStatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  miniStatText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  progressTrack: {
    height: 10,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },

  // 7-day strip
  weekCardContent: {
    padding: spacing.md + 2,
    gap: spacing.sm + 2,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  weekMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  weekGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  weekDayCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: radii.sm + 2,
    borderWidth: 1.5,
    gap: 6,
  },
  weekDayInitial: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  weekDotsCol: {
    gap: 3,
    alignItems: 'center',
  },
  weekDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  weekFraction: {
    fontFamily: fonts.bold,
    fontSize: 10,
  },

  // Prayer Cards
  prayerList: {
    gap: spacing.sm + 2,
  },
  prayerCardContent: {
    padding: spacing.md + 2,
    gap: spacing.sm + 2,
  },
  prayerMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  prayerCheckCircle: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerTitleBlock: {
    flex: 1,
  },
  prayerNameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  prayerLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 16,
  },
  prayerArabic: {
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  prayerHint: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 1,
  },
  prayerStateBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  prayerStateText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  prayerChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  prayerStatusChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  statusChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  sunnahChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  sunnahChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },

  // Fasting Section
  fastSummaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fastSummaryCard: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  fastSummaryValue: {
    fontFamily: fonts.black,
    fontSize: 26,
    lineHeight: 30,
  },
  fastSummaryLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  fastEditorContent: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  fastEditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 2,
  },
  fastTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  fastEditorTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 16,
  },
  fastStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  fastStatusBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.6,
    marginTop: 4,
  },
  fastStatusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fastStatusPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fastStatusPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  fastTypeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fastTypeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  fastTypeChipText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  fastNoteInput: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 74,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  saveNoteBtn: {
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  noteHintText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },

  // Recent Fasts
  recentSection: {
    gap: spacing.sm + 2,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  recentHeading: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
  },
  recentCount: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  recentList: {
    gap: spacing.sm,
  },
  recentItemContent: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 6,
  },
  recentItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  recentItemLeft: {
    flex: 1,
  },
  recentItemDate: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  recentItemFullDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  recentBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentTypePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  recentTypeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  recentStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  recentStatusText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  recentNote: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },

  // Saved / Empty States
  emptyCardContent: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyBody: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyActionBtn: {
    marginTop: spacing.sm,
  },
  savedCardContent: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  savedArabicText: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 33,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  savedQuote: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  savedReference: {
    fontFamily: fonts.bold,
    fontSize: 12,
    textAlign: 'center',
  },
  savedFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm + 2,
    paddingTop: spacing.sm + 2,
    marginTop: 2,
    borderTopWidth: 1,
  },
  savedActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  savedActionText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
});
