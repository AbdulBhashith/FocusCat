import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bookmark,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Moon,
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

import { FishIcon } from '@/components/ui/Icons';
import { GlassBackdrop } from '@/components/ui/GlassBackdrop';
import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  DAILY_REFLECTIONS,
  FAST_TYPE_META,
  PRAYER_META,
  formatYearMonth,
  getDailyReflection,
  getDefaultFastTypeForDay,
  getDaySalahCount,
  getLast7DaysSalah,
  getMonthFastingCalendar,
  getMonthSalahCalendar,
  getPrayerMetaForDay,
  getRandomReflection,
  getRecentFasts,
  isFridayDayKey,
  shiftYearMonth,
  type DailyReflection,
  type FastStatus,
  type FastType,
  type PrayerName,
  type PrayerStatus,
  type ReflectionKindFilter,
} from '@/domain/deen';
import { shiftDayKey } from '@/domain/notes';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type DeenTab = 'salah' | 'fasting' | 'saved';
type TimeView = 'daily' | 'weekly' | 'monthly';

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const PRAYER_INITIALS: Record<PrayerName, string> = {
  fajr: 'F',
  dhuhr: 'D',
  asr: 'A',
  maghrib: 'M',
  isha: 'I',
};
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

function getCompactReflectionLabel(reflection: DailyReflection): string {
  const prefix = reflection.kind === 'quran' ? 'Daily Verse' : 'Daily Hadith';
  const cleanRef = reflection.reference.replace(/^Quran,\s*/i, '').trim();
  return `${prefix} • ${cleanRef}`;
}

const TIME_VIEW_OPTIONS: readonly { key: TimeView; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

const REFLECTION_FILTER_OPTIONS: readonly { key: ReflectionKindFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'quran', label: 'Quran' },
  { key: 'hadith', label: 'Hadith' },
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
  const { awardBonusFish } = useFocusCat();
  const [rewardToast, setRewardToast] = useState<string | null>(null);

  const showRewardToast = (message: string) => {
    setRewardToast(message);
    setTimeout(() => {
      setRewardToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };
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
  const [salahView, setSalahView] = useState<TimeView>('daily');
  const [fastingView, setFastingView] = useState<TimeView>('daily');
  const [reflectionExpanded, setReflectionExpanded] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayDayKey);
  const currentYearMonth = todayDayKey.slice(0, 7);
  const [calendarMonth, setCalendarMonth] = useState<string>(currentYearMonth);

  // Reflection state
  const [reflectionFilter, setReflectionFilter] = useState<ReflectionKindFilter>('all');
  const [activeReflection, setActiveReflection] = useState<DailyReflection>(dailyReflection);
  const [isShuffled, setIsShuffled] = useState(false);

  // Fasting draft state (synced with selectedDayKey)
  const selectedFast = fastingByDay[selectedDayKey];
  const [draftFastType, setDraftFastType] = useState<FastType>(
    () => selectedFast?.type ?? getDefaultFastTypeForDay(selectedDayKey),
  );
  const [noteDraft, setNoteDraft] = useState<string>(selectedFast?.note ?? '');
  const [showFastCustomize, setShowFastCustomize] = useState(false);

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

  // Sync calendarMonth automatically when selectedDayKey enters a different month
  useEffect(() => {
    const nextMonth = selectedDayKey.slice(0, 7);
    setCalendarMonth((prev) => (prev === nextMonth ? prev : nextMonth));
  }, [selectedDayKey]);

  // Sync fast draft inputs when switching day or when entry changes externally
  useEffect(() => {
    setDraftFastType(selectedFast?.type ?? getDefaultFastTypeForDay(selectedDayKey));
    setNoteDraft(selectedFast?.note ?? '');
  }, [selectedDayKey, selectedFast?.type, selectedFast?.note]);

  // Collapse customization panel when switching days
  useEffect(() => {
    setShowFastCustomize(false);
  }, [selectedDayKey]);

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

  const weeklySalahSummary = useMemo(() => {
    let prayed = 0;
    let completeDays = 0;
    for (const day of last7Days) {
      prayed += day.count;
      if (day.count === 5) completeDays += 1;
    }
    return { prayed, total: last7Days.length * 5, completeDays };
  }, [last7Days]);

  const last7DaysFasting = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dayKey = shiftDayKey(todayDayKey, -i);
        return {
          dayKey,
          entry: fastingByDay[dayKey],
        };
      }),
    [fastingByDay, todayDayKey],
  );

  const weeklyFastingSummary = useMemo(() => {
    let fasted = 0;
    let intention = 0;
    for (const item of last7DaysFasting) {
      if (item.entry?.status === 'fasted') fasted += 1;
      else if (item.entry?.status === 'intention') intention += 1;
    }
    return { fasted, intention };
  }, [last7DaysFasting]);

  const monthSalah = useMemo(
    () => getMonthSalahCalendar(salahByDay, calendarMonth, todayDayKey),
    [salahByDay, calendarMonth, todayDayKey],
  );

  const monthFast = useMemo(
    () => getMonthFastingCalendar(fastingByDay, calendarMonth, todayDayKey),
    [fastingByDay, calendarMonth, todayDayKey],
  );

  const canGoNextMonth = calendarMonth < currentYearMonth;
  const calendarMonthLabel = useMemo(
    () => formatYearMonth(calendarMonth),
    [calendarMonth],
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

  const handleStepMonth = (delta: number) => {
    const next = shiftYearMonth(calendarMonth, delta);
    if (next > currentYearMonth) return;
    haptics.select();
    setCalendarMonth(next);
  };

  const handleSelectCalendarDay = (
    dayKey: string | null,
    isFuture: boolean,
    targetTab: 'salah' | 'fasting',
  ) => {
    if (!dayKey || isFuture) return;
    haptics.select();
    setSelectedDayKey(dayKey);
    if (targetTab === 'salah') {
      setSalahView('daily');
    } else {
      setFastingView('daily');
    }
  };

  const handleTogglePrayerMain = (prayer: PrayerName, currentStatus: PrayerStatus) => {
    if (currentStatus === 'prayed') {
      haptics.tap();
      setPrayerStatus(selectedDayKey, prayer, 'pending');
    } else {
      haptics.success();
      const res = setPrayerStatus(selectedDayKey, prayer, 'prayed');
      if (res.fishAwarded > 0) {
        awardBonusFish(res.fishAwarded);
        showRewardToast(
          res.allFiveBonus
            ? `+${res.fishAwarded} fish earned! (Includes +5 bonus for all 5 prayers!)`
            : `+${res.fishAwarded} fish earned for praying!`,
        );
      }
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
    const res = setPrayerStatus(selectedDayKey, prayer, next);
    if (res.fishAwarded > 0) {
      awardBonusFish(res.fishAwarded);
      showRewardToast(
        res.allFiveBonus
          ? `+${res.fishAwarded} fish earned! (Includes +5 bonus for all 5 prayers!)`
          : `+${res.fishAwarded} fish earned for praying!`,
      );
    }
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
    return isNight ? '#4A3F3A' : colors.borderStrong;
  };

  const getFastTypeDotColor = (type: FastType): string => {
    switch (type) {
      case 'ramadan':
        return colors.peach;
      case 'sunnah_mon_thu':
        return colors.sage;
      case 'ayyam_al_beed':
        return colors.sky;
      case 'qada':
        return colors.lavender;
      case 'nafl':
        return colors.blush;
    }
  };

  // High-contrast label colors on soft accent surfaces (Day & Night safe across all 4 themes)
  const sageLabelColor = isNight ? colors.sage : '#2C6A3F';
  const honeyLabelColor = isNight ? colors.honey : '#7A5408';
  const lavenderLabelColor = isNight ? colors.lavender : '#5E4793';
  const skyLabelColor = isNight ? colors.sky : colors.skyDark;

  // Crisp active pill fills & text across Day & Night
  const onTimeActiveBg = isNight ? colors.sage : colors.sageDark;
  const onTimeActiveText = isNight ? '#132419' : '#FFFFFF';
  const lateActiveBg = colors.honey;
  const lateActiveText = '#3A2B24';
  const qadaActiveBg = isNight ? colors.lavender : colors.lavenderDark;
  const qadaActiveText = isNight ? '#211635' : '#FFFFFF';

  const renderTimeViewSwitcher = (
    value: TimeView,
    onChange: (next: TimeView) => void,
    accessibilityPrefix: string,
  ) => (
    <View
      style={[
        styles.viewSwitcherBar,
        { backgroundColor: colors.creamMuted, borderColor: colors.border },
      ]}
    >
      {TIME_VIEW_OPTIONS.map((opt) => {
        const active = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => {
              if (!active) {
                haptics.select();
                onChange(opt.key);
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
            accessibilityLabel={`${accessibilityPrefix} ${opt.label} view`}
          >
            <Text
              style={[
                styles.viewSwitcherText,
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
  );

  const renderCalendarHeader = (title: string) => (
    <View style={styles.calHeader}>
      <Text style={[styles.calTitle, { color: colors.ink }]} numberOfLines={1}>
        {title}
      </Text>
      <View
        style={[
          styles.calNavRow,
          { backgroundColor: colors.creamMuted, borderColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => handleStepMonth(-1)}
          style={({ pressed }) => [
            styles.calNavBtn,
            { opacity: pressed ? 0.65 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
        >
          <ChevronLeft size={15} color={colors.ink} strokeWidth={2.6} />
        </Pressable>
        <Text
          style={[styles.calMonthLabel, { color: colors.ink }]}
          numberOfLines={1}
        >
          {calendarMonthLabel}
        </Text>
        <Pressable
          onPress={() => handleStepMonth(1)}
          disabled={!canGoNextMonth}
          style={({ pressed }) => [
            styles.calNavBtn,
            { opacity: !canGoNextMonth ? 0.35 : pressed ? 0.65 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Next month"
        >
          <ChevronRight size={15} color={colors.ink} strokeWidth={2.6} />
        </Pressable>
      </View>
    </View>
  );

  const renderMonthSalahCalendar = () => (
    <SoftCard
      tint={colors.creamCard}
      lipHeight={3}
      contentStyle={styles.calCardContent}
    >
      {renderCalendarHeader('Monthly Tracker')}

      {/* 4 Mini Stats Pills */}
      <View style={styles.calStatsRow}>
        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.sageSoft, borderColor: colors.sage },
          ]}
        >
          <Text style={[styles.calStatValue, { color: sageLabelColor }]}>
            {monthSalah.onTimePrayers}
          </Text>
          <Text style={[styles.calStatLabel, { color: sageLabelColor }]}>
            On-time
          </Text>
        </View>

        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.honeySoft, borderColor: colors.honey },
          ]}
        >
          <Text style={[styles.calStatValue, { color: honeyLabelColor }]}>
            {monthSalah.latePrayers}
          </Text>
          <Text style={[styles.calStatLabel, { color: honeyLabelColor }]}>
            Late
          </Text>
        </View>

        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.lavenderSoft, borderColor: colors.lavender },
          ]}
        >
          <Text style={[styles.calStatValue, { color: lavenderLabelColor }]}>
            {monthSalah.qadaPrayers}
          </Text>
          <Text style={[styles.calStatLabel, { color: lavenderLabelColor }]}>
            Qada
          </Text>
        </View>

        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.skySoft, borderColor: colors.sky },
          ]}
        >
          <Text style={[styles.calStatValue, { color: skyLabelColor }]}>
            {monthSalah.completeAnyDays}
          </Text>
          <Text style={[styles.calStatLabel, { color: skyLabelColor }]}>
            5/5 Days
          </Text>
        </View>
      </View>

      {/* Weekday Header Row */}
      <View style={styles.calWeekdayRow}>
        {WEEKDAY_INITIALS.map((letter, idx) => (
          <View key={`salah-wd-${idx}`} style={styles.calWeekdayCell}>
            <Text style={[styles.calWeekdayText, { color: colors.inkMuted }]}>
              {letter}
            </Text>
          </View>
        ))}
      </View>

      {/* 7-Column Calendar Grid */}
      <View style={styles.calGrid}>
        {monthSalah.cells.map((cell, idx) => {
          if (!cell.dayKey || cell.dayNumber === null) {
            return <View key={`salah-empty-${idx}`} style={styles.calCellWrap} />;
          }

          const isSelected = cell.dayKey === selectedDayKey;
          const isToday = cell.isToday;

          let cellBg = isNight ? colors.creamDeep : colors.creamMuted;
          let cellBorder = 'transparent';
          let cellTextColor = colors.inkSoft;

          if (cell.tone === 'ontime') {
            cellBg = colors.sageSoft;
            cellBorder = colors.sage;
            cellTextColor = sageLabelColor;
          } else if (cell.tone === 'late') {
            cellBg = colors.honeySoft;
            cellBorder = colors.honey;
            cellTextColor = honeyLabelColor;
          } else if (cell.tone === 'qada') {
            cellBg = colors.lavenderSoft;
            cellBorder = colors.lavender;
            cellTextColor = lavenderLabelColor;
          } else if (cell.tone === 'partial') {
            cellBg = colors.creamCard;
            cellBorder = colors.borderStrong;
            cellTextColor = colors.ink;
          }

          if (isSelected && cell.tone === 'empty') {
            cellBg = colors.peachTint;
          }

          const finalBorderWidth = isSelected || isToday ? 2 : cell.tone !== 'empty' ? 1.2 : 1;
          const finalBorderColor = isSelected
            ? isToday
              ? colors.peach
              : colors.ink
            : isToday
              ? colors.peach
              : cellBorder;

          return (
            <View key={cell.dayKey} style={styles.calCellWrap}>
              <Pressable
                onPress={() =>
                  handleSelectCalendarDay(cell.dayKey, cell.isFuture, 'salah')
                }
                disabled={cell.isFuture}
                style={({ pressed }) => [
                  styles.calCell,
                  styles.calSalahCell,
                  {
                    backgroundColor: cellBg,
                    borderWidth: finalBorderWidth,
                    borderColor: finalBorderColor,
                    opacity: cell.isFuture ? 0.36 : pressed ? 0.72 : 1,
                  },
                  isSelected && [
                    styles.calCellSelected,
                    { shadowColor: colors.shadowColor },
                  ],
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: cell.isFuture }}
                accessibilityLabel={`${cell.dayKey}, ${cell.prayedCount} on-time, ${cell.lateCount} late, ${cell.qadaCount} qada`}
              >
                {isToday ? (
                  <View
                    style={[
                      styles.calTodayPip,
                      { backgroundColor: colors.peach },
                    ]}
                  />
                ) : null}
                <Text
                  style={[
                    styles.calDayNum,
                    {
                      color: cell.isFuture ? colors.inkMuted : cellTextColor,
                    },
                    (isSelected || isToday || cell.tone === 'ontime') &&
                      styles.calDayNumStrong,
                  ]}
                >
                  {cell.dayNumber}
                </Text>

                {cell.totalLogged > 0 ? (
                  <View style={styles.calDotsRow}>
                    {PRAYER_META.map((meta) => (
                      <View
                        key={meta.name}
                        style={[
                          styles.calMiniDot,
                          {
                            backgroundColor: getPrayerDotColor(
                              cell.statuses[meta.name],
                            ),
                          },
                        ]}
                      />
                    ))}
                  </View>
                ) : (
                  <View style={styles.calDotsPlaceholder} />
                )}
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* Legend Row */}
      <View style={[styles.calLegendRow, { borderTopColor: colors.border }]}>
        <View style={styles.calLegendItem}>
          <View
            style={[
              styles.calLegendSwatch,
              { backgroundColor: colors.sageSoft, borderColor: colors.sage },
            ]}
          />
          <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
            On-time
          </Text>
        </View>
        <View style={styles.calLegendItem}>
          <View
            style={[
              styles.calLegendSwatch,
              { backgroundColor: colors.honeySoft, borderColor: colors.honey },
            ]}
          />
          <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
            Late
          </Text>
        </View>
        <View style={styles.calLegendItem}>
          <View
            style={[
              styles.calLegendSwatch,
              { backgroundColor: colors.lavenderSoft, borderColor: colors.lavender },
            ]}
          />
          <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
            Qada
          </Text>
        </View>
        <View style={styles.calLegendItem}>
          <View
            style={[
              styles.calLegendSwatch,
              { backgroundColor: colors.creamCard, borderColor: colors.borderStrong },
            ]}
          />
          <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
            Partial
          </Text>
        </View>
        <View style={styles.calLegendItem}>
          <View
            style={[
              styles.calLegendSwatch,
              styles.calLegendTodayRing,
              { borderColor: colors.peach },
            ]}
          />
          <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
            Today
          </Text>
        </View>
      </View>
    </SoftCard>
  );

  const renderMonthFastingCalendar = () => (
    <SoftCard
      tint={colors.creamCard}
      lipHeight={3}
      contentStyle={styles.calCardContent}
    >
      {renderCalendarHeader('Monthly Fasting Calendar')}

      {/* 3 Mini Stats Pills */}
      <View style={styles.calStatsRow}>
        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.sageSoft, borderColor: colors.sage },
          ]}
        >
          <Text style={[styles.calStatValue, { color: sageLabelColor }]}>
            {monthFast.fastedDays}
          </Text>
          <Text style={[styles.calStatLabel, { color: sageLabelColor }]}>
            Fasted
          </Text>
        </View>

        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.honeySoft, borderColor: colors.honey },
          ]}
        >
          <Text style={[styles.calStatValue, { color: honeyLabelColor }]}>
            {monthFast.intentionDays}
          </Text>
          <Text style={[styles.calStatLabel, { color: honeyLabelColor }]}>
            Intentions
          </Text>
        </View>

        <View
          style={[
            styles.calStatPill,
            { backgroundColor: colors.skySoft, borderColor: colors.sky },
          ]}
        >
          <Text style={[styles.calStatValue, { color: skyLabelColor }]}>
            {totalFastCount}
          </Text>
          <Text style={[styles.calStatLabel, { color: skyLabelColor }]}>
            Total Fasts
          </Text>
        </View>
      </View>

      {/* Weekday Header Row */}
      <View style={styles.calWeekdayRow}>
        {WEEKDAY_INITIALS.map((letter, idx) => (
          <View key={`fast-wd-${idx}`} style={styles.calWeekdayCell}>
            <Text style={[styles.calWeekdayText, { color: colors.inkMuted }]}>
              {letter}
            </Text>
          </View>
        ))}
      </View>

      {/* 7-Column Calendar Grid */}
      <View style={styles.calGrid}>
        {monthFast.cells.map((cell, idx) => {
          if (!cell.dayKey || cell.dayNumber === null) {
            return <View key={`fast-empty-${idx}`} style={styles.calCellWrap} />;
          }

          const isSelected = cell.dayKey === selectedDayKey;
          const isToday = cell.isToday;

          let cellBg = isNight ? colors.creamDeep : colors.creamMuted;
          let cellBorder = 'transparent';
          let cellTextColor = colors.inkSoft;

          if (cell.status === 'fasted') {
            cellBg = colors.sageSoft;
            cellBorder = colors.sage;
            cellTextColor = sageLabelColor;
          } else if (cell.status === 'intention') {
            cellBg = colors.honeySoft;
            cellBorder = colors.honey;
            cellTextColor = honeyLabelColor;
          }

          if (isSelected && cell.status === 'none') {
            cellBg = colors.peachTint;
          }

          const finalBorderWidth =
            isSelected || isToday ? 2 : cell.status !== 'none' ? 1.2 : 1;
          const finalBorderColor = isSelected
            ? isToday
              ? colors.peach
              : colors.ink
            : isToday
              ? colors.peach
              : cellBorder;

          return (
            <View key={cell.dayKey} style={styles.calCellWrap}>
              <Pressable
                onPress={() =>
                  handleSelectCalendarDay(cell.dayKey, cell.isFuture, 'fasting')
                }
                disabled={cell.isFuture}
                style={({ pressed }) => [
                  styles.calCell,
                  styles.calFastCell,
                  {
                    backgroundColor: cellBg,
                    borderWidth: finalBorderWidth,
                    borderColor: finalBorderColor,
                    opacity: cell.isFuture ? 0.36 : pressed ? 0.72 : 1,
                  },
                  isSelected && [
                    styles.calCellSelected,
                    { shadowColor: colors.shadowColor },
                  ],
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: cell.isFuture }}
                accessibilityLabel={`${cell.dayKey}, ${
                  cell.status === 'none'
                    ? 'no fast logged'
                    : `${cell.status}${cell.type ? ` (${getFastTypeLabel(cell.type)})` : ''}`
                }`}
              >
                {isToday ? (
                  <View
                    style={[
                      styles.calTodayPip,
                      { backgroundColor: colors.peach },
                    ]}
                  />
                ) : null}
                <Text
                  style={[
                    styles.calDayNum,
                    {
                      color: cell.isFuture ? colors.inkMuted : cellTextColor,
                    },
                    (isSelected || isToday || cell.status === 'fasted') &&
                      styles.calDayNumStrong,
                  ]}
                >
                  {cell.dayNumber}
                </Text>

                {cell.status !== 'none' && cell.type ? (
                  <View
                    style={[
                      styles.calTypeDot,
                      { backgroundColor: getFastTypeDotColor(cell.type) },
                    ]}
                  />
                ) : (
                  <View style={styles.calTypeDotPlaceholder} />
                )}
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* Status + Fast-Type Legend */}
      <View style={[styles.calLegendBlock, { borderTopColor: colors.border }]}>
        <View style={styles.calLegendGroup}>
          <View style={styles.calLegendItem}>
            <View
              style={[
                styles.calLegendSwatch,
                { backgroundColor: colors.sageSoft, borderColor: colors.sage },
              ]}
            />
            <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
              Fasted
            </Text>
          </View>
          <View style={styles.calLegendItem}>
            <View
              style={[
                styles.calLegendSwatch,
                { backgroundColor: colors.honeySoft, borderColor: colors.honey },
              ]}
            />
            <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
              Intention
            </Text>
          </View>
          <View style={styles.calLegendItem}>
            <View
              style={[
                styles.calLegendSwatch,
                styles.calLegendTodayRing,
                { borderColor: colors.peach },
              ]}
            />
            <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
              Today
            </Text>
          </View>
        </View>

        <View style={styles.calLegendGroup}>
          {FAST_TYPE_META.map((meta) => (
            <View key={meta.type} style={styles.calLegendItem}>
              <View
                style={[
                  styles.calLegendTypeDot,
                  { backgroundColor: getFastTypeDotColor(meta.type) },
                ]}
              />
              <Text style={[styles.calLegendTypeText, { color: colors.inkMuted }]}>
                {meta.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </SoftCard>
  );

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
        <ChevronLeft size={15} color={colors.ink} strokeWidth={2.6} />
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
          <Calendar size={12} color={sageLabelColor} strokeWidth={2.4} />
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
        <ChevronRight size={15} color={colors.ink} strokeWidth={2.6} />
      </Pressable>
    </View>
  );

  const renderReflectionBadge = (reflection: DailyReflection) => {
    const isQuran = reflection.kind === 'quran';
    const bg = isQuran ? colors.sageSoft : colors.lavenderSoft;
    const fg = isQuran ? sageLabelColor : lavenderLabelColor;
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

  const renderCompactReflectionBanner = () => {
    const isQuran = activeReflection.kind === 'quran';
    const accentBorder = isQuran ? colors.sage : colors.lavender;
    const iconBg = isQuran ? colors.sageSoft : colors.lavenderSoft;
    const iconFg = isQuran ? sageLabelColor : lavenderLabelColor;
    return (
      <Pressable
        onPress={() => {
          haptics.select();
          setReflectionExpanded(true);
        }}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
        accessibilityRole="button"
        accessibilityLabel={`Expand ${getCompactReflectionLabel(activeReflection)}`}
      >
        <SoftCard
          tint={colors.creamCard}
          borderColor={accentBorder}
          lipColor={
            isQuran
              ? isNight
                ? '#1C3023'
                : '#CFE7D5'
              : isNight
                ? '#29203A'
                : '#DCD2F0'
          }
          lipHeight={2}
          radius={radii.md}
          contentStyle={styles.reflectionBannerContent}
        >
          <View style={[styles.reflectionBannerIcon, { backgroundColor: iconBg }]}>
            {isQuran ? (
              <BookOpen size={13} color={iconFg} strokeWidth={2.5} />
            ) : (
              <Sparkles size={13} color={iconFg} strokeWidth={2.5} />
            )}
          </View>
          <Text
            style={[styles.reflectionBannerText, { color: colors.ink }]}
            numberOfLines={1}
          >
            {getCompactReflectionLabel(activeReflection)}
          </Text>
          <View style={styles.reflectionBannerAction}>
            <Text style={[styles.reflectionBannerExpand, { color: colors.inkMuted }]}>
              Expand
            </Text>
            <ChevronDown size={15} color={colors.inkMuted} strokeWidth={2.5} />
          </View>
        </SoftCard>
      </Pressable>
    );
  };

  const renderFullReflectionCard = (allowCollapse: boolean) => (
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

        {allowCollapse ? (
          <Pressable
            onPress={() => {
              haptics.select();
              setReflectionExpanded(false);
            }}
            style={({ pressed }) => [
              styles.collapsePillBtn,
              {
                backgroundColor: colors.creamMuted,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Collapse daily reflection"
          >
            <Text style={[styles.collapsePillText, { color: colors.inkSoft }]}>
              Collapse
            </Text>
            <ChevronUp size={14} color={colors.inkSoft} strokeWidth={2.5} />
          </Pressable>
        ) : (
          <Text style={[styles.pickCaption, { color: colors.inkMuted }]}>
            {isShuffled ? 'Random pick' : "Today's pick"}
          </Text>
        )}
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
                color={isCurrentBookmarked ? colors.honeyDark : colors.inkSoft}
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
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.cream }]}
    >
      <GlassBackdrop />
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
            { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xxl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Compact Segmented Section Switcher */}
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

          {/* Collapsible Daily Verse / Hadith (compact banner on Salah/Fasting, full on Saved or expanded) */}
          {activeTab === 'saved'
            ? renderFullReflectionCard(false)
            : reflectionExpanded
              ? renderFullReflectionCard(true)
              : renderCompactReflectionBanner()}

          {/* Reward Toast */}
          {rewardToast ? (
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: radii.md,
                  borderWidth: 1.5,
                  backgroundColor: colors.skySoft,
                  borderColor: colors.sky,
                },
              ]}
            >
              <FishIcon size={16} color={colors.sky} accent="#CBE8FB" />
              <Text
                style={{
                  flex: 1,
                  fontFamily: fonts.extraBold,
                  fontSize: 12,
                  color: isNight ? colors.sky : colors.skyDark,
                }}
              >
                {rewardToast}
              </Text>
            </View>
          ) : null}

          {/* ================= SALAH SECTION ================= */}
          {activeTab === 'salah' ? (
            <View style={styles.sectionStack}>
              {renderTimeViewSwitcher(salahView, setSalahView, 'Salah')}

              {/* --- Salah: Daily (zero-scroll one-screen) --- */}
              {salahView === 'daily' ? (
                <>
                  {renderDateSwitcher()}

                  {/* Slim Progress Bar Card */}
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
                    lipHeight={2}
                    radius={radii.md}
                    contentStyle={styles.progressCardContent}
                  >
                    <View style={styles.progressTopRow}>
                      <View style={styles.progressTitleInline}>
                        <Text style={[styles.progressCount, { color: colors.ink }]}>
                          {selectedSalahCount}/5 Prayers
                        </Text>
                        <Text
                          style={[
                            styles.progressSubtitle,
                            {
                              color:
                                selectedSalahCount === 5
                                  ? sageLabelColor
                                  : colors.inkMuted,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedSalahCount === 5
                            ? '• All done!'
                            : `• ${5 - selectedSalahCount} left`}
                        </Text>
                      </View>

                      <View style={styles.progressBadgesRow}>
                        {selectedSunnahCount > 0 ? (
                          <View
                            style={[
                              styles.miniStatBadge,
                              {
                                backgroundColor: colors.honeySoft,
                                borderColor: colors.honey,
                              },
                            ]}
                          >
                            <Star
                              size={10}
                              color={colors.honeyDark}
                              fill={colors.honey}
                              strokeWidth={2.4}
                            />
                            <Text
                              style={[styles.miniStatText, { color: honeyLabelColor }]}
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
                                { color: lavenderLabelColor },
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
                            width: `${Math.max(
                              selectedSalahCount > 0 ? 6 : 0,
                              salahProgress * 100,
                            )}%`,
                            backgroundColor: colors.sage,
                          },
                        ]}
                      />
                    </View>
                  </SoftCard>

                  {/* Single Compact 5-Row Salah SoftCard */}
                  <SoftCard
                    tint={colors.creamCard}
                    borderColor={colors.border}
                    lipHeight={3}
                    radius={radii.lg}
                    contentStyle={styles.compactSalahCardContent}
                  >
                    {PRAYER_META.map((meta, idx) => {
                      const dayMeta = getPrayerMetaForDay(meta.name, selectedDayKey);
                      const entry = selectedDayLog?.[meta.name];
                      const status: PrayerStatus = entry?.status ?? 'pending';
                      const hasSunnah = Boolean(entry?.sunnah);
                      const isLast = idx === PRAYER_META.length - 1;

                      const rowTint =
                        status === 'prayed'
                          ? isNight
                            ? 'rgba(120, 194, 142, 0.12)'
                            : 'rgba(124, 196, 145, 0.13)'
                          : status === 'late'
                            ? isNight
                              ? 'rgba(249, 207, 104, 0.11)'
                              : 'rgba(248, 201, 87, 0.15)'
                            : status === 'qada'
                              ? isNight
                                ? 'rgba(190, 168, 232, 0.12)'
                                : 'rgba(179, 157, 224, 0.14)'
                              : 'transparent';

                      const statusDotColor =
                        status === 'prayed'
                          ? colors.sage
                          : status === 'late'
                            ? colors.honey
                            : status === 'qada'
                              ? colors.lavender
                              : isNight
                                ? '#4A3F3A'
                                : colors.borderStrong;

                      return (
                        <View
                          key={meta.name}
                          style={[
                            styles.compactPrayerRow,
                            {
                              backgroundColor: rowTint,
                              borderBottomWidth: isLast ? 0 : 1,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          {/* Top line: Prayer Name • Arabic (left) + Sunnah pill (right) */}
                          <View style={styles.compactPrayerTopRow}>
                            <Pressable
                              onPress={() => handleTogglePrayerMain(meta.name, status)}
                              style={({ pressed }) => [
                                styles.compactPrayerLeft,
                                { opacity: pressed ? 0.65 : 1 },
                              ]}
                              accessibilityRole="button"
                              accessibilityLabel={`${dayMeta.label} (${dayMeta.arabic}), currently ${status}. Tap to toggle on-time.`}
                            >
                              <View
                                style={[
                                  styles.compactPrayerDot,
                                  { backgroundColor: statusDotColor },
                                ]}
                              />
                              <Text
                                style={[styles.compactPrayerLabel, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {dayMeta.label}
                              </Text>
                              <Text
                                style={[
                                  styles.compactPrayerArabic,
                                  { color: colors.inkMuted },
                                ]}
                                numberOfLines={1}
                              >
                                • {dayMeta.arabic}
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() => handleToggleSunnah(meta.name)}
                              style={({ pressed }) => [
                                styles.compactSunnahBtn,
                                {
                                  backgroundColor: hasSunnah
                                    ? colors.honeySoft
                                    : colors.creamMuted,
                                  borderColor: hasSunnah
                                    ? colors.honey
                                    : colors.borderStrong,
                                  opacity: pressed ? 0.72 : 1,
                                },
                              ]}
                              accessibilityRole="button"
                              accessibilityState={{ selected: hasSunnah }}
                              accessibilityLabel={`${dayMeta.label} Sunnah`}
                            >
                              <Star
                                size={11}
                                color={hasSunnah ? colors.honeyDark : colors.inkMuted}
                                fill={hasSunnah ? colors.honey : 'transparent'}
                                strokeWidth={2.4}
                              />
                              <Text
                                style={[
                                  styles.compactSunnahText,
                                  {
                                    color: hasSunnah ? honeyLabelColor : colors.inkSoft,
                                  },
                                ]}
                              >
                                Sunnah
                              </Text>
                            </Pressable>
                          </View>

                          {/* Bottom line: On-time | Late | Qada */}
                          <View style={styles.compactPrayerPills}>
                            {(
                              [
                                {
                                  key: 'prayed',
                                  label: 'On-time',
                                  activeBg: onTimeActiveBg,
                                  activeText: onTimeActiveText,
                                },
                                {
                                  key: 'late',
                                  label: 'Late',
                                  activeBg: lateActiveBg,
                                  activeText: lateActiveText,
                                },
                                {
                                  key: 'qada',
                                  label: 'Qada',
                                  activeBg: qadaActiveBg,
                                  activeText: qadaActiveText,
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
                                    styles.compactStatusPill,
                                    {
                                      backgroundColor: selected
                                        ? chip.activeBg
                                        : colors.creamMuted,
                                      borderColor: selected
                                        ? chip.activeBg
                                        : colors.borderStrong,
                                      opacity: pressed ? 0.72 : 1,
                                    },
                                  ]}
                                  accessibilityRole="button"
                                  accessibilityState={{ selected }}
                                  accessibilityLabel={`${dayMeta.label} ${chip.label}`}
                                >
                                  <Text
                                    style={[
                                      styles.compactStatusPillText,
                                      {
                                        color: selected
                                          ? chip.activeText
                                          : colors.inkSoft,
                                      },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {chip.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      );
                    })}

                    {/* Calm Sunnah Helper Legend */}
                    <View
                      style={[
                        styles.salahLegendFooter,
                        {
                          borderTopColor: colors.border,
                          backgroundColor: isNight
                            ? 'rgba(249, 207, 104, 0.06)'
                            : 'rgba(248, 201, 87, 0.1)',
                        },
                      ]}
                    >
                      <Text
                        style={[styles.salahLegendText, { color: colors.inkSoft }]}
                      >
                        <Text style={{ color: isNight ? colors.honey : colors.honeyDark }}>
                          ★{' '}
                        </Text>
                        Sunnah: optional prayers before/after Fard • +2 fish per prayer (+5 bonus for 5/5!)
                      </Text>
                    </View>
                  </SoftCard>
                </>
              ) : null}

              {/* --- Salah: Weekly (7-day consistency rows, tap to jump to Daily) --- */}
              {salahView === 'weekly' ? (
                <SoftCard
                  tint={colors.creamCard}
                  lipHeight={3}
                  contentStyle={styles.weeklyCardContent}
                >
                  <View style={styles.weekHeaderRow}>
                    <View>
                      <Text style={[styles.weekTitle, { color: colors.ink }]}>
                        Last 7 Days
                      </Text>
                      <Text style={[styles.weekMeta, { color: colors.inkMuted }]}>
                        {weeklySalahSummary.prayed}/{weeklySalahSummary.total} logged •{' '}
                        {salahStreak > 0
                          ? `${salahStreak}d streak`
                          : 'Tap a day to log'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.weeklySummaryBadge,
                        {
                          backgroundColor: colors.sageSoft,
                          borderColor: colors.sage,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.weeklySummaryBadgeText, { color: sageLabelColor }]}
                      >
                        {weeklySalahSummary.completeDays}/7 full
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.weeklyListWrap,
                      { borderColor: colors.border },
                    ]}
                  >
                    {[...last7Days].reverse().map((day, idx, arr) => {
                      const isSelected = day.dayKey === selectedDayKey;
                      const isToday = day.dayKey === todayDayKey;
                      const isComplete = day.count === 5;
                      const dateObj = parseLocalDayKey(day.dayKey);
                      const isLast = idx === arr.length - 1;
                      return (
                        <Pressable
                          key={day.dayKey}
                          onPress={() => {
                            haptics.select();
                            setSelectedDayKey(day.dayKey);
                            setSalahView('daily');
                          }}
                          style={({ pressed }) => [
                            styles.weeklySalahRow,
                            {
                              backgroundColor: isSelected
                                ? isNight
                                  ? colors.creamMuted
                                  : colors.peachTint
                                : 'transparent',
                              borderBottomWidth: isLast ? 0 : 1,
                              borderBottomColor: colors.border,
                              opacity: pressed ? 0.72 : 1,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${formatFriendlyDate(day.dayKey, todayDayKey)}, ${day.count} of 5 prayers. Tap to open daily view.`}
                        >
                          <View style={styles.weeklyDayLeft}>
                            <Text
                              style={[
                                styles.weeklyDayPrimary,
                                {
                                  color: isToday
                                    ? isNight
                                      ? colors.peach
                                      : colors.peachDark
                                    : colors.ink,
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {formatFriendlyDate(day.dayKey, todayDayKey)}
                            </Text>
                            <Text
                              style={[
                                styles.weeklyDaySecondary,
                                { color: colors.inkMuted },
                              ]}
                              numberOfLines={1}
                            >
                              {WEEKDAY_SHORT[dateObj.getDay()]},{' '}
                              {MONTH_SHORT[dateObj.getMonth()]} {dateObj.getDate()}
                            </Text>
                          </View>

                          <View style={styles.weeklyDotsRow}>
                            {PRAYER_META.map((meta) => {
                              const status = day.log[meta.name]?.status ?? 'pending';
                              const pipInitial =
                                meta.name === 'dhuhr' && isFridayDayKey(day.dayKey)
                                  ? 'J'
                                  : PRAYER_INITIALS[meta.name];
                              const bg =
                                status === 'prayed'
                                  ? onTimeActiveBg
                                  : status === 'late'
                                    ? lateActiveBg
                                    : status === 'qada'
                                      ? qadaActiveBg
                                      : isNight
                                        ? colors.creamDeep
                                        : colors.creamMuted;
                              const fg =
                                status === 'prayed'
                                  ? onTimeActiveText
                                  : status === 'late'
                                    ? lateActiveText
                                    : status === 'qada'
                                      ? qadaActiveText
                                      : colors.inkMuted;
                              return (
                                <View
                                  key={meta.name}
                                  style={[
                                    styles.weeklyPrayerPip,
                                    {
                                      backgroundColor: bg,
                                      borderColor:
                                        status === 'pending'
                                          ? colors.borderStrong
                                          : 'transparent',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.weeklyPrayerPipText,
                                      { color: fg },
                                    ]}
                                  >
                                    {pipInitial}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>

                          <View style={styles.weeklyRightMeta}>
                            <Text
                              style={[
                                styles.weeklyFraction,
                                {
                                  color: isComplete
                                    ? sageLabelColor
                                    : colors.inkSoft,
                                },
                              ]}
                            >
                              {day.count}/5
                            </Text>
                            <ChevronRight
                              size={14}
                              color={colors.inkMuted}
                              strokeWidth={2.4}
                            />
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Compact Legend */}
                  <View style={styles.calLegendRowNoTop}>
                    <View style={styles.calLegendItem}>
                      <View
                        style={[
                          styles.calLegendSwatch,
                          {
                            backgroundColor: onTimeActiveBg,
                            borderColor: onTimeActiveBg,
                          },
                        ]}
                      />
                      <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
                        On-time
                      </Text>
                    </View>
                    <View style={styles.calLegendItem}>
                      <View
                        style={[
                          styles.calLegendSwatch,
                          {
                            backgroundColor: lateActiveBg,
                            borderColor: lateActiveBg,
                          },
                        ]}
                      />
                      <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
                        Late
                      </Text>
                    </View>
                    <View style={styles.calLegendItem}>
                      <View
                        style={[
                          styles.calLegendSwatch,
                          {
                            backgroundColor: qadaActiveBg,
                            borderColor: qadaActiveBg,
                          },
                        ]}
                      />
                      <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
                        Qada
                      </Text>
                    </View>
                    <View style={styles.calLegendItem}>
                      <View
                        style={[
                          styles.calLegendSwatch,
                          {
                            backgroundColor: isNight
                              ? colors.creamDeep
                              : colors.creamMuted,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      />
                      <Text style={[styles.calLegendText, { color: colors.inkSoft }]}>
                        Pending
                      </Text>
                    </View>
                  </View>
                </SoftCard>
              ) : null}

              {/* --- Salah: Monthly (calendar + 4 stats + legend) --- */}
              {salahView === 'monthly' ? renderMonthSalahCalendar() : null}
            </View>
          ) : null}

          {/* ================= FASTING SECTION ================= */}
          {activeTab === 'fasting' ? (
            <View style={styles.sectionStack}>
              {renderTimeViewSwitcher(fastingView, setFastingView, 'Fasting')}

              {/* --- Fasting: Daily (stats + date switcher + editor) --- */}
              {fastingView === 'daily' ? (
                <>
                  {/* Compact Summary Pills */}
                  <View style={styles.fastSummaryRow}>
                    <SoftCard
                      style={styles.flex}
                      tint={colors.sageSoft}
                      borderColor={colors.sage}
                      lipColor={isNight ? '#1C3023' : '#C4E3CC'}
                      lipHeight={3}
                      radius={radii.md + 2}
                      contentStyle={styles.fastSummaryCard}
                    >
                      <Text style={[styles.fastSummaryValue, { color: colors.ink }]}>
                        {monthlyFastCount}
                      </Text>
                      <Text
                        style={[styles.fastSummaryLabel, { color: sageLabelColor }]}
                      >
                        This Month
                      </Text>
                    </SoftCard>

                    <SoftCard
                      style={styles.flex}
                      tint={colors.lavenderSoft}
                      borderColor={colors.lavender}
                      lipColor={isNight ? '#271E38' : '#D8CDF0'}
                      lipHeight={3}
                      radius={radii.md + 2}
                      contentStyle={styles.fastSummaryCard}
                    >
                      <Text style={[styles.fastSummaryValue, { color: colors.ink }]}>
                        {totalFastCount}
                      </Text>
                      <Text
                        style={[
                          styles.fastSummaryLabel,
                          { color: lavenderLabelColor },
                        ]}
                      >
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
                              ? sageLabelColor
                              : currentFastStatus === 'intention'
                                ? honeyLabelColor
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
                                    ? sageLabelColor
                                    : honeyLabelColor,
                              },
                            ]}
                          >
                            {currentFastStatus === 'fasted' ? 'Fasted' : 'Intention'}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Primary One-Tap Action Row */}
                    <View style={styles.fastPrimaryRow}>
                      <TactileButton
                        label={
                          currentFastStatus === 'fasted'
                            ? 'Fasted ✓  (Tap to undo)'
                            : 'Mark Fasted'
                        }
                        variant="sage"
                        size="sm"
                        onPress={() =>
                          handleSelectFastStatus(
                            currentFastStatus === 'fasted' ? 'none' : 'fasted',
                          )
                        }
                        style={styles.fastPrimaryBtn}
                        accessibilityLabel={
                          currentFastStatus === 'fasted'
                            ? 'Fasted. Tap to undo.'
                            : `Mark fasted as ${getFastTypeLabel(draftFastType)}`
                        }
                      />

                      <Pressable
                        onPress={() =>
                          handleSelectFastStatus(
                            currentFastStatus === 'intention' ? 'none' : 'intention',
                          )
                        }
                        style={({ pressed }) => [
                          styles.fastIntentionBtn,
                          {
                            backgroundColor:
                              currentFastStatus === 'intention'
                                ? lateActiveBg
                                : colors.creamMuted,
                            borderColor:
                              currentFastStatus === 'intention'
                                ? lateActiveBg
                                : colors.borderStrong,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: currentFastStatus === 'intention',
                        }}
                      >
                        <Text
                          style={[
                            styles.fastIntentionBtnText,
                            {
                              color:
                                currentFastStatus === 'intention'
                                  ? lateActiveText
                                  : colors.inkSoft,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {currentFastStatus === 'intention'
                            ? 'Intention Set'
                            : 'Set Intention'}
                        </Text>
                      </Pressable>
                    </View>

                    {/* Summary Type Chip + Collapsible Customize Toggle */}
                    <View style={styles.fastCustomizeBar}>
                      <View
                        style={[
                          styles.fastTypeSummaryChip,
                          {
                            backgroundColor: colors.lavenderSoft,
                            borderColor: colors.lavender,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.weeklyFastTypeDot,
                            { backgroundColor: getFastTypeDotColor(draftFastType) },
                          ]}
                        />
                        <Text
                          style={[
                            styles.fastTypeSummaryText,
                            { color: lavenderLabelColor },
                          ]}
                          numberOfLines={1}
                        >
                          Type: {getFastTypeLabel(draftFastType)}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => {
                          haptics.select();
                          setShowFastCustomize((prev) => !prev);
                        }}
                        style={({ pressed }) => [
                          styles.fastCustomizeToggle,
                          { opacity: pressed ? 0.65 : 1 },
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: showFastCustomize }}
                      >
                        <Text
                          style={[
                            styles.fastCustomizeToggleText,
                            { color: colors.inkSoft },
                          ]}
                          numberOfLines={1}
                        >
                          Customize type or add note {showFastCustomize ? '▴' : '▾'}
                        </Text>
                      </Pressable>
                    </View>

                    {/* Collapsed-by-default Type & Note Controls */}
                    {showFastCustomize ? (
                      <View
                        style={[
                          styles.fastCustomizePanel,
                          { borderTopColor: colors.border },
                        ]}
                      >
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
                                    borderColor: selected
                                      ? colors.lavender
                                      : colors.border,
                                    opacity: pressed ? 0.8 : 1,
                                  },
                                ]}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                              >
                                <Text
                                  style={[
                                    styles.fastTypeChipText,
                                    {
                                      color: selected
                                        ? lavenderLabelColor
                                        : colors.inkSoft,
                                    },
                                  ]}
                                >
                                  {meta.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>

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
                        ) : currentFastStatus === 'none' &&
                          noteDraft.trim().length > 0 ? (
                          <Text
                            style={[styles.noteHintText, { color: colors.inkMuted }]}
                          >
                            Tap Mark Fasted or Set Intention above to save this note.
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </SoftCard>
                </>
              ) : null}

              {/* --- Fasting: Weekly (7-day fasting strip, tap to jump to Daily) --- */}
              {fastingView === 'weekly' ? (
                <SoftCard
                  tint={colors.creamCard}
                  lipHeight={3}
                  contentStyle={styles.weeklyCardContent}
                >
                  <View style={styles.weekHeaderRow}>
                    <View>
                      <Text style={[styles.weekTitle, { color: colors.ink }]}>
                        Last 7 Days
                      </Text>
                      <Text style={[styles.weekMeta, { color: colors.inkMuted }]}>
                        Tap any day to log or edit
                      </Text>
                    </View>
                    <View style={styles.weeklyFastBadgesRow}>
                      <View
                        style={[
                          styles.weeklySummaryBadge,
                          {
                            backgroundColor: colors.sageSoft,
                            borderColor: colors.sage,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.weeklySummaryBadgeText,
                            { color: sageLabelColor },
                          ]}
                        >
                          {weeklyFastingSummary.fasted} Fasted
                        </Text>
                      </View>
                      {weeklyFastingSummary.intention > 0 ? (
                        <View
                          style={[
                            styles.weeklySummaryBadge,
                            {
                              backgroundColor: colors.honeySoft,
                              borderColor: colors.honey,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.weeklySummaryBadgeText,
                              { color: honeyLabelColor },
                            ]}
                          >
                            {weeklyFastingSummary.intention} Plan
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View
                    style={[
                      styles.weeklyListWrap,
                      { borderColor: colors.border },
                    ]}
                  >
                    {last7DaysFasting.map((item, idx) => {
                      const status: FastStatus = item.entry?.status ?? 'none';
                      const isFasted = status === 'fasted';
                      const isIntention = status === 'intention';
                      const isToday = item.dayKey === todayDayKey;
                      const isSelected = item.dayKey === selectedDayKey;
                      const dateObj = parseLocalDayKey(item.dayKey);
                      const isLast = idx === last7DaysFasting.length - 1;

                      return (
                        <Pressable
                          key={item.dayKey}
                          onPress={() => {
                            haptics.select();
                            setSelectedDayKey(item.dayKey);
                            setFastingView('daily');
                          }}
                          style={({ pressed }) => [
                            styles.weeklyFastRow,
                            {
                              backgroundColor: isSelected
                                ? isNight
                                  ? colors.creamMuted
                                  : colors.peachTint
                                : 'transparent',
                              borderBottomWidth: isLast ? 0 : 1,
                              borderBottomColor: colors.border,
                              opacity: pressed ? 0.72 : 1,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${formatFriendlyDate(item.dayKey, todayDayKey)}, ${
                            status === 'none'
                              ? 'not fasting'
                              : `${status}, ${getFastTypeLabel(item.entry?.type ?? 'nafl')}`
                          }. Tap to open daily view.`}
                        >
                          <View style={styles.weeklyFastTopRow}>
                            <View style={styles.weeklyDayLeft}>
                              <Text
                                style={[
                                  styles.weeklyDayPrimary,
                                  {
                                    color: isToday
                                      ? isNight
                                        ? colors.peach
                                        : colors.peachDark
                                      : colors.ink,
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {formatFriendlyDate(item.dayKey, todayDayKey)}
                              </Text>
                              <Text
                                style={[
                                  styles.weeklyDaySecondary,
                                  { color: colors.inkMuted },
                                ]}
                                numberOfLines={1}
                              >
                                {WEEKDAY_SHORT[dateObj.getDay()]},{' '}
                                {MONTH_SHORT[dateObj.getMonth()]} {dateObj.getDate()}
                              </Text>
                            </View>

                            <View style={styles.weeklyFastChipsRight}>
                              {status !== 'none' && item.entry ? (
                                <View
                                  style={[
                                    styles.weeklyFastTypeChip,
                                    { backgroundColor: colors.lavenderSoft },
                                  ]}
                                >
                                  <View
                                    style={[
                                      styles.weeklyFastTypeDot,
                                      {
                                        backgroundColor: getFastTypeDotColor(
                                          item.entry.type,
                                        ),
                                      },
                                    ]}
                                  />
                                  <Text
                                    style={[
                                      styles.weeklyFastTypeText,
                                      { color: lavenderLabelColor },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {getFastTypeLabel(item.entry.type)}
                                  </Text>
                                </View>
                              ) : null}

                              <View
                                style={[
                                  styles.weeklyFastStatusBadge,
                                  {
                                    backgroundColor: isFasted
                                      ? colors.sageSoft
                                      : isIntention
                                        ? colors.honeySoft
                                        : colors.creamMuted,
                                    borderColor: isFasted
                                      ? colors.sage
                                      : isIntention
                                        ? colors.honey
                                        : colors.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.weeklyFastStatusText,
                                    {
                                      color: isFasted
                                        ? sageLabelColor
                                        : isIntention
                                          ? honeyLabelColor
                                          : colors.inkMuted,
                                    },
                                  ]}
                                >
                                  {isFasted
                                    ? 'Fasted'
                                    : isIntention
                                      ? 'Intention'
                                      : 'None'}
                                </Text>
                              </View>

                              <ChevronRight
                                size={14}
                                color={colors.inkMuted}
                                strokeWidth={2.4}
                              />
                            </View>
                          </View>

                          {item.entry?.note ? (
                            <Text
                              style={[
                                styles.weeklyFastNote,
                                { color: colors.inkSoft },
                              ]}
                              numberOfLines={1}
                            >
                              {item.entry.note}
                            </Text>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </SoftCard>
              ) : null}

              {/* --- Fasting: Monthly (calendar + monthly stats + legend + Recent Fasts) --- */}
              {fastingView === 'monthly' ? (
                <>
                  {renderMonthFastingCalendar()}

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
                          Track Ramadan, Mon/Thu, White Days, Qada, or voluntary Nafl
                          fasts at your own pace.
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
                                setFastingView('daily');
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
                                      style={[
                                        styles.recentItemDate,
                                        { color: colors.ink },
                                      ]}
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
                                        { backgroundColor: colors.lavenderSoft },
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.recentTypeText,
                                          { color: lavenderLabelColor },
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
                                              ? sageLabelColor
                                              : honeyLabelColor,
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
                                    style={[
                                      styles.recentNote,
                                      { color: colors.inkSoft },
                                    ]}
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
                </>
              ) : null}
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
    paddingBottom: spacing.sm,
    gap: spacing.sm + 2,
  },
  backBtn: {
    width: 36,
    height: 36,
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
    fontSize: 20,
    lineHeight: 24,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    marginTop: 0,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  streakPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 2,
    gap: spacing.sm + 2,
  },

  // Compact Collapsible Reflection Banner
  reflectionBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 8,
  },
  reflectionBannerIcon: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  reflectionBannerText: {
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  reflectionBannerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  reflectionBannerExpand: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  collapsePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  collapsePillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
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

  // Segmented Switcher (Salah | Fasting | Saved)
  segmentedBar: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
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

  // 3-Way Time View Switcher (Daily | Weekly | Monthly)
  viewSwitcherBar: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    gap: 3,
  },
  viewSwitcherBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewSwitcherText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },

  sectionStack: {
    gap: spacing.sm + 2,
  },

  // Date Switcher (compact)
  dateSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 5,
    borderRadius: radii.md + 2,
    borderWidth: 1.5,
    gap: 6,
  },
  dateArrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radii.sm + 2,
  },
  dateArrowText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
  dateCenterBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 1,
  },
  dateCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  datePrimaryText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  dateSecondaryText: {
    fontFamily: fonts.semiBold,
    fontSize: 10.5,
    marginTop: 0,
  },

  // Slim Salah Progress Card
  progressCardContent: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 7,
  },
  progressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressTitleInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  progressCount: {
    fontFamily: fonts.black,
    fontSize: 14.5,
  },
  progressSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    flexShrink: 1,
  },
  progressBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  miniStatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  miniStatText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  progressTrack: {
    height: 7,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },

  // Weekly Shared Styles
  weeklyCardContent: {
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  weekTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
  },
  weekMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginTop: 1,
  },
  weeklyFastBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  weeklySummaryBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  weeklySummaryBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  weeklyListWrap: {
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  weeklySalahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  weeklyDayLeft: {
    width: 86,
    flexShrink: 0,
  },
  weeklyDayPrimary: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  weeklyDaySecondary: {
    fontFamily: fonts.semiBold,
    fontSize: 10.5,
    lineHeight: 13,
  },
  weeklyDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  weeklyPrayerPip: {
    width: 21,
    height: 21,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weeklyPrayerPipText: {
    fontFamily: fonts.extraBold,
    fontSize: 9.5,
  },
  weeklyRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
    minWidth: 38,
    justifyContent: 'flex-end',
  },
  weeklyFraction: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  calLegendRowNoTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 2,
  },

  // Weekly Fasting Rows
  weeklyFastRow: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 4,
  },
  weeklyFastTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  weeklyFastChipsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    justifyContent: 'flex-end',
  },
  weeklyFastTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
    flexShrink: 1,
  },
  weeklyFastTypeDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  weeklyFastTypeText: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
  },
  weeklyFastStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  weeklyFastStatusText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  weeklyFastNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
  },

  // Monthly Calendar Cards (Salah & Fasting)
  calCardContent: {
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  calTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
    flexShrink: 1,
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 3,
    paddingVertical: 2,
    gap: 2,
  },
  calNavBtn: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    paddingHorizontal: 4,
    minWidth: 96,
    textAlign: 'center',
  },
  calStatsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  calStatPill: {
    flex: 1,
    borderRadius: radii.sm + 2,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  calStatValue: {
    fontFamily: fonts.black,
    fontSize: 16,
    lineHeight: 19,
  },
  calStatLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  calWeekdayRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  calWeekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 2,
  },
  calWeekdayText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCellWrap: {
    width: '14.2857%',
    padding: 2,
  },
  calCell: {
    width: '100%',
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1,
    position: 'relative',
  },
  calSalahCell: {
    height: 44,
    gap: 4,
  },
  calFastCell: {
    height: 42,
    gap: 3,
  },
  calCellSelected: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  calTodayPip: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 4,
    height: 4,
    borderRadius: radii.pill,
  },
  calDayNum: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 15,
  },
  calDayNumStrong: {
    fontFamily: fonts.black,
  },
  calDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  calMiniDot: {
    width: 4,
    height: 4,
    borderRadius: radii.pill,
  },
  calDotsPlaceholder: {
    height: 4,
  },
  calTypeDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  calTypeDotPlaceholder: {
    height: 6,
  },
  calLegendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  calLegendBlock: {
    gap: 7,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  calLegendGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  calLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calLegendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
    borderWidth: 1,
  },
  calLegendTodayRing: {
    backgroundColor: 'transparent',
    borderWidth: 1.8,
  },
  calLegendText: {
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  calLegendTypeDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  calLegendTypeText: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
  },

  // Compact Zero-Scroll 5-Row Salah Card (2-line rows for 360dp clarity)
  compactSalahCardContent: {
    padding: 0,
    overflow: 'hidden',
  },
  compactPrayerRow: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 7,
  },
  compactPrayerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compactPrayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  compactPrayerDot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  compactPrayerLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    lineHeight: 18,
  },
  compactPrayerArabic: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
  },
  compactPrayerPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactStatusPill: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactStatusPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
    lineHeight: 14,
  },
  compactSunnahBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  compactSunnahText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    lineHeight: 13,
  },
  salahLegendFooter: {
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  salahLegendText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },

  // Fasting Section
  fastSummaryRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  fastSummaryCard: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 1,
  },
  fastSummaryValue: {
    fontFamily: fonts.black,
    fontSize: 22,
    lineHeight: 26,
  },
  fastSummaryLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  fastEditorContent: {
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  fastEditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
  fastPrimaryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
    marginTop: 2,
  },
  fastPrimaryBtn: {
    flex: 1,
  },
  fastIntentionBtn: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: radii.sm + 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  fastIntentionBtnText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },
  fastCustomizeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  fastTypeSummaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  fastTypeSummaryText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
  fastCustomizeToggle: {
    paddingVertical: 4,
  },
  fastCustomizeToggleText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
  fastCustomizePanel: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.6,
    marginTop: 4,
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
