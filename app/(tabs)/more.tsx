import { useRouter, type Href } from 'expo-router';
import {
  BellRing,
  BookOpen,
  Cake,
  CheckSquare,
  ChevronRight,
  Flame,
  Moon,
  Settings,
  ShieldCheck,
  StickyNote,
  Users,
  Wallet,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SoftCard } from '@/components/ui/SoftCard';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { WelcomeModal } from '@/components/ui/WelcomeModal';
import { getDaySalahCount } from '@/domain/deen';
import { computeMonthFinanceSummary } from '@/domain/finance';
import { computeTodayHabitsSummary } from '@/domain/habits';
import { getNextOccurrence, sortUpcomingReminders } from '@/domain/notes';
import { computeTripBalances } from '@/domain/split';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export default function LifeHubScreen() {
  const router = useRouter();
  const { colors, isNight, themeId } = useTheme();
  const { state: focusState, setUserName, setAvatarId } = useFocusCat();
  const [profileOpen, setProfileOpen] = useState(false);
  const lm = focusState.lifeModules;

  useEffect(() => {
    if (!lm.enabled) {
      router.replace('/(tabs)');
    }
  }, [lm.enabled, router]);

  const anyModuleEnabled =
    lm.notes || lm.todos || lm.reminders || lm.habits || lm.deen || lm.finance;
  const {
    notes,
    todos,
    reminders,
    todayDayKey,
    dailyReflection,
    todaySalah,
    salahStreak,
    fastingByDay,
    monthlyFastCount,
    trips,
    finance,
    habits,
  } = useLife();

  const habitSummary = useMemo(
    () => computeTodayHabitsSummary(habits, todayDayKey),
    [habits, todayDayKey],
  );

  const openTodos = useMemo(() => todos.filter((t) => !t.done).length, [todos]);
  const pinnedNotes = useMemo(() => notes.filter((n) => n.pinned).length, [notes]);
  const nextReminder = useMemo(() => {
    const sorted = sortUpcomingReminders(reminders, todayDayKey);
    if (sorted.length === 0) return null;
    const occ = getNextOccurrence(sorted[0], todayDayKey);
    return { item: sorted[0], occ };
  }, [reminders, todayDayKey]);

  const salahCount = getDaySalahCount(todaySalah);
  const todayFast = fastingByDay[todayDayKey];
  const fastLabel =
    todayFast?.status === 'fasted'
      ? 'Fasted today'
      : todayFast?.status === 'intention'
        ? 'Intention set'
        : `${monthlyFastCount} fasts this month`;

  const financeSummary = useMemo(
    () => computeMonthFinanceSummary(finance, todayDayKey.slice(0, 7)),
    [finance, todayDayKey],
  );

  const tripPreview = useMemo(() => {
    if (financeSummary.txCount > 0) {
      const sym = finance.currencySymbol;
      const netAmt = `${sym}${Math.abs(financeSummary.net).toFixed(0)}`;
      const parts = [`${sym}${financeSummary.expense.toFixed(0)} spent`];
      if (trips.length > 0) parts.push(`${trips.length} ${trips.length === 1 ? 'trip' : 'trips'}`);
      return {
        label: parts.join(' • '),
        amount: financeSummary.net >= 0 ? `+${netAmt}` : `-${netAmt}`,
        positive: financeSummary.net >= 0,
      };
    }
    if (trips.length === 0) return { label: 'Track income, expenses, budgets & trip splits', amount: null as string | null, positive: true };
    const latest = trips[0];
    const report = computeTripBalances(latest);
    if (Math.abs(report.myNet) < 0.01) {
      return { label: `${latest.name} • All settled`, amount: null, positive: true };
    }
    const amt = `${latest.currencySymbol}${Math.abs(report.myNet).toFixed(0)}`;
    return report.myNet > 0
      ? { label: `${latest.name} • You get back`, amount: `+${amt}`, positive: true }
      : { label: `${latest.name} • You owe`, amount: amt, positive: false };
  }, [financeSummary, finance.currencySymbol, trips]);

  const navigate = (path: '/notes' | '/deen' | '/split' | '/habits', tab?: string) => {
    haptics.select();
    const href = (tab ? { pathname: path, params: { tab } } : path) as Href;
    router.push(href);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeId === 'glass' ? 'transparent' : colors.cream }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={[styles.title, { color: colors.ink }]} numberOfLines={1}>
              {focusState.userName ? `Welcome, ${focusState.userName}` : 'Life Hub'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
              Notes, reminders, daily deen &amp; finance
            </Text>
          </View>
          <Pressable
            onPress={() => {
              haptics.select();
              setProfileOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Edit your display picture, name and offline privacy info"
          >
            <UserAvatar avatarId={focusState.avatarId} userName={focusState.userName} size={44} />
          </Pressable>
        </View>

        {/* Daily Reflection Preview */}
        {lm.deen ? (
          <Pressable onPress={() => navigate('/deen')}>
            <SoftCard
              tint={colors.sageSoft}
              borderColor={colors.sage}
              lipColor={colors.sageDark}
              lipHeight={4}
              contentStyle={styles.reflectionCard}
            >
              <View style={styles.reflectionTop}>
                <View style={[styles.kindPill, { backgroundColor: colors.creamCard }]}>
                  <BookOpen size={12} color={isNight ? colors.sage : colors.sageDark} />
                  <Text style={[styles.kindText, { color: isNight ? colors.sage : colors.sageDark }]}>
                    {dailyReflection.kind === 'quran' ? 'DAILY QURAN VERSE' : 'DAILY HADITH'}
                  </Text>
                </View>
                <ChevronRight size={17} color={isNight ? colors.sage : colors.sageDark} />
              </View>
              <Text style={[styles.reflectionQuote, { color: colors.ink }]} numberOfLines={3}>
                “{dailyReflection.text}”
              </Text>
              <Text style={[styles.reflectionRef, { color: colors.inkSoft }]}>
                — {dailyReflection.reference}
              </Text>
            </SoftCard>
          </Pressable>
        ) : null}

        {/* Quick Life Tiles */}
        {lm.notes || lm.todos ? (
          <View style={styles.grid}>
            {lm.notes ? (
              <Pressable style={styles.gridCell} onPress={() => navigate('/notes', 'notes')}>
                <SoftCard contentStyle={styles.tileContent} lipHeight={4}>
                  <View style={[styles.iconCircle, { backgroundColor: colors.honeySoft }]}>
                    <StickyNote size={22} color={isNight ? colors.honey : colors.honeyDark} strokeWidth={2.3} />
                  </View>
                  <Text style={[styles.tileTitle, { color: colors.ink }]}>Keep Notes</Text>
                  <Text style={[styles.tileMeta, { color: colors.inkMuted }]}>
                    {notes.length} {notes.length === 1 ? 'note' : 'notes'}
                    {pinnedNotes > 0 ? ` • ${pinnedNotes} pinned` : ''}
                  </Text>
                </SoftCard>
              </Pressable>
            ) : null}

            {lm.todos ? (
              <Pressable style={styles.gridCell} onPress={() => navigate('/notes', 'todos')}>
                <SoftCard contentStyle={styles.tileContent} lipHeight={4}>
                  <View style={[styles.iconCircle, { backgroundColor: colors.skySoft }]}>
                    <CheckSquare size={22} color={isNight ? colors.sky : colors.skyDark} strokeWidth={2.3} />
                  </View>
                  <Text style={[styles.tileTitle, { color: colors.ink }]}>To-Do List</Text>
                  <Text style={[styles.tileMeta, { color: colors.inkMuted }]}>
                    {openTodos === 0 ? 'All caught up' : `${openTodos} active ${openTodos === 1 ? 'task' : 'tasks'}`}
                  </Text>
                </SoftCard>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Reminders Card (Birthdays, Anniversaries & Events) */}
        {lm.reminders ? (
          <Pressable onPress={() => navigate('/notes', 'reminders')}>
            <SoftCard contentStyle={styles.rowCard} lipHeight={4}>
              <View style={[styles.rowIcon, { backgroundColor: colors.blushSoft }]}>
                {nextReminder?.item.type === 'birthday' ? (
                  <Cake size={22} color={isNight ? colors.blush : colors.blushDark} strokeWidth={2.3} />
                ) : (
                  <BellRing size={22} color={isNight ? colors.blush : colors.blushDark} strokeWidth={2.3} />
                )}
              </View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>Reminders &amp; Occasions</Text>
                <Text style={[styles.rowMeta, { color: colors.inkMuted }]} numberOfLines={1}>
                  {nextReminder
                    ? `${nextReminder.item.title} • ${nextReminder.occ.label}`
                    : 'Save birthdays, anniversaries & special days'}
                </Text>
              </View>
              <View style={[styles.countChip, { backgroundColor: colors.blushSoft }]}>
                <Text style={[styles.countText, { color: isNight ? colors.blush : colors.blushDark }]}>
                  {reminders.length}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.inkMuted} />
            </SoftCard>
          </Pressable>
        ) : null}

        {/* Habit Tracker Card */}
        {lm.habits ? (
          <Pressable onPress={() => navigate('/habits')}>
            <SoftCard contentStyle={styles.rowCard} lipHeight={4}>
              <View style={[styles.rowIcon, { backgroundColor: colors.honeySoft }]}>
                <Flame size={22} color={isNight ? colors.honey : colors.honeyDark} strokeWidth={2.3} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>Habit Tracker</Text>
                <Text style={[styles.rowMeta, { color: colors.inkMuted }]} numberOfLines={1}>
                  {habits.length === 0
                    ? 'Build daily streaks • 3–10 fish next day'
                    : `${habitSummary.completedToday}/${habitSummary.scheduledToday} done today • settled next day`}
                </Text>
              </View>
              <View style={[styles.countChip, { backgroundColor: colors.honeySoft }]}>
                <Text style={[styles.countText, { color: isNight ? colors.honey : colors.honeyDark }]}>
                  {habitSummary.bestActiveStreak > 0
                    ? `${habitSummary.bestActiveStreak}d`
                    : `${habitSummary.completedToday}/${habitSummary.scheduledToday}`}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.inkMuted} />
            </SoftCard>
          </Pressable>
        ) : null}

        {/* Daily Salah & Fasting Tracker Card */}
        {lm.deen ? (
          <Pressable onPress={() => navigate('/deen', 'salah')}>
            <SoftCard contentStyle={styles.rowCard} lipHeight={4}>
              <View style={[styles.rowIcon, { backgroundColor: colors.lavenderSoft }]}>
                <Moon size={22} color={isNight ? colors.lavender : colors.lavenderDark} strokeWidth={2.3} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>Salah &amp; Fasting</Text>
                <Text style={[styles.rowMeta, { color: colors.inkMuted }]} numberOfLines={1}>
                  {salahCount}/5 prayers today • {fastLabel}
                </Text>
              </View>
              <View style={[styles.countChip, { backgroundColor: colors.sageSoft }]}>
                <Text style={[styles.countText, { color: isNight ? colors.sage : colors.sageDark }]}>
                  {salahStreak > 0 ? `${salahStreak}d` : `${salahCount}/5`}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.inkMuted} />
            </SoftCard>
          </Pressable>
        ) : null}

        {/* Finance & Split Card */}
        {lm.finance ? (
          <Pressable onPress={() => navigate('/split')}>
            <SoftCard contentStyle={styles.rowCard} lipHeight={4}>
              <View style={[styles.rowIcon, { backgroundColor: colors.peachSoft }]}>
                <Users size={22} color={isNight ? colors.peach : colors.peachDark} strokeWidth={2.3} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>Finance &amp; Split</Text>
                <Text style={[styles.rowMeta, { color: colors.inkMuted }]} numberOfLines={1}>
                  {tripPreview.label}
                </Text>
              </View>
              {tripPreview.amount ? (
                <View
                  style={[
                    styles.countChip,
                    {
                      backgroundColor: tripPreview.positive ? colors.sageSoft : colors.blushSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: tripPreview.positive
                          ? isNight
                            ? colors.sage
                            : colors.sageDark
                          : isNight
                            ? colors.blush
                            : colors.blushDark,
                      },
                    ]}
                  >
                    {tripPreview.amount}
                  </Text>
                </View>
              ) : (
                <Wallet size={17} color={colors.inkMuted} />
              )}
              <ChevronRight size={18} color={colors.inkMuted} />
            </SoftCard>
          </Pressable>
        ) : null}

        {!anyModuleEnabled ? (
          <SoftCard contentStyle={{ alignItems: 'center', gap: 10, paddingVertical: 24 }} lipHeight={3}>
            <Settings size={26} color={colors.inkMuted} />
            <Text style={[styles.rowTitle, { color: colors.ink }]}>All Life modules are hidden</Text>
            <Text style={[styles.rowMeta, { color: colors.inkMuted, textAlign: 'center' }]}>
              Your saved data is safe. Turn modules back on in Focus → Settings → Life Tab &amp; Modules.
            </Text>
          </SoftCard>
        ) : null}

        {/* 100% Offline Privacy Footer Pill */}
        <Pressable
          onPress={() => {
            haptics.select();
            setProfileOpen(true);
          }}
          style={[
            styles.offlineFooter,
            { backgroundColor: colors.creamCard, borderColor: colors.border },
          ]}
        >
          <ShieldCheck
            size={16}
            color={isNight ? colors.sage : colors.sageDark}
            strokeWidth={2.4}
          />
          <Text style={[styles.offlineText, { color: colors.inkSoft }]}>
            100% Offline • All data stays privately on your phone
          </Text>
        </Pressable>
      </ScrollView>

      <WelcomeModal
        visible={profileOpen}
        initialName={focusState.userName}
        initialAvatarId={focusState.avatarId}
        isFirstLaunch={false}
        onSave={(name, avatarId) => {
          setUserName(name);
          setAvatarId(avatarId);
          setProfileOpen(false);
        }}
        onSkip={() => setProfileOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 26,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    marginTop: 2,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reflectionCard: {
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  reflectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  kindText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  reflectionQuote: {
    fontFamily: fonts.bold,
    fontSize: 14.5,
    lineHeight: 21,
  },
  reflectionRef: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCell: {
    flex: 1,
  },
  tileContent: {
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontFamily: fonts.black,
    fontSize: 16,
  },
  tileMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rowIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: fonts.black,
    fontSize: 16,
  },
  rowMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    marginTop: 2,
  },
  countChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  countText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  avatarInitial: {
    fontFamily: fonts.black,
    fontSize: 18,
  },
  offlineFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radii.pill,
    borderWidth: 1.2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  offlineText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
});
