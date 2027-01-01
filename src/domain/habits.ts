// Pure domain types and helpers for Habits and idempotent Fish rewards (Habits + Salah).

import {
  getDaySalahCount,
  type DaySalahLog,
  type PrayerName,
  type PrayerStatus,
} from './deen';
import { parseDayKey, shiftDayKey } from './notes';

// ---------------------------------------------------------------------------
// Reward Constants
// ---------------------------------------------------------------------------

export const SALAH_PRAYER_REWARD = 2;
export const SALAH_ALL_FIVE_BONUS = 5;
export const HABIT_DAY_MIN_REWARD = 3;
export const HABIT_DAY_MAX_REWARD = 10;
/** @deprecated Alias for HABIT_DAY_MIN_REWARD; habit rewards now settle next-day only (min 3 / max 10 per day). */
export const HABIT_DAILY_REWARD = HABIT_DAY_MIN_REWARD;
export const HABIT_STREAK_MILESTONES: readonly { days: number; fish: number }[] = [
  { days: 7, fish: 10 },
  { days: 30, fish: 25 },
  { days: 100, fish: 50 },
];

// ---------------------------------------------------------------------------
// Types & Metadata
// ---------------------------------------------------------------------------

export type HabitCategory =
  | 'health'
  | 'mind'
  | 'work'
  | 'learning'
  | 'spiritual'
  | 'other';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom';

export interface HabitItem {
  id: string;
  title: string;
  category: HabitCategory;
  colorHex: string;
  frequency: HabitFrequency;
  customDays?: number[]; // 0 = Sun .. 6 = Sat
  goalNote?: string;
  completedDayKeys: string[];
  createdAt: string;
}

export interface HabitCategoryMeta {
  id: HabitCategory;
  label: string;
  colorHex: string;
}

export const HABIT_CATEGORIES: readonly HabitCategoryMeta[] = [
  { id: 'health', label: 'Health', colorHex: '#5FA87A' },
  { id: 'mind', label: 'Mind', colorHex: '#8E7AC6' },
  { id: 'work', label: 'Work', colorHex: '#D98C54' },
  { id: 'learning', label: 'Learning', colorHex: '#4E8FB8' },
  { id: 'spiritual', label: 'Spiritual', colorHex: '#C79248' },
  { id: 'other', label: 'Other', colorHex: '#8B7E74' },
];

export interface HabitStarterSuggestion {
  title: string;
  category: HabitCategory;
  colorHex: string;
  frequency: HabitFrequency;
  goalNote?: string;
}

export const HABIT_STARTER_SUGGESTIONS: readonly HabitStarterSuggestion[] = [
  {
    title: 'Drink Water',
    category: 'health',
    colorHex: '#4E8FB8',
    frequency: 'daily',
    goalNote: '8 glasses through the day',
  },
  {
    title: 'Read 20 min',
    category: 'learning',
    colorHex: '#8E7AC6',
    frequency: 'daily',
    goalNote: 'A chapter before winding down',
  },
  {
    title: 'Walk 30 min',
    category: 'health',
    colorHex: '#5FA87A',
    frequency: 'daily',
    goalNote: 'Fresh air & gentle movement',
  },
  {
    title: 'Journal',
    category: 'mind',
    colorHex: '#C79248',
    frequency: 'daily',
    goalNote: '3 lines of gratitude or reflection',
  },
  {
    title: 'Stretch',
    category: 'health',
    colorHex: '#D98C54',
    frequency: 'daily',
    goalNote: '5–10 minutes for shoulders & back',
  },
  {
    title: 'No Social Media',
    category: 'mind',
    colorHex: '#8B7E74',
    frequency: 'daily',
    goalNote: 'Keep mornings calm & scroll-free',
  },
];

export interface CreateHabitInput {
  id?: string;
  title: string;
  category?: HabitCategory;
  colorHex?: string;
  frequency?: HabitFrequency;
  customDays?: number[];
  goalNote?: string;
}

export type UpdateHabitPatch = Partial<
  Pick<
    HabitItem,
    'title' | 'category' | 'colorHex' | 'frequency' | 'customDays' | 'goalNote'
  >
>;

export interface HabitRewardOutcome {
  completed: boolean;
  fishAwarded: number;
  milestone?: number;
  updatedRewardedKeys: Record<string, true>;
}

export interface HabitSettlementResult {
  fishAwarded: number;
  dayFish: number;
  milestoneFish: number;
  settledDays: string[];
  updatedRewardedKeys: Record<string, true>;
}

export interface SalahRewardOutcome {
  fishAwarded: number;
  allFiveBonus: boolean;
  updatedRewardedKeys: Record<string, true>;
}

export interface HabitDayStatus {
  dayKey: string;
  scheduled: boolean;
  done: boolean;
}

export interface TodayHabitsSummary {
  scheduledToday: number;
  completedToday: number;
  bestActiveStreak: number;
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

let habitIdCounter = 0;
function makeHabitId(): string {
  habitIdCounter += 1;
  return `habit-${Date.now().toString(36)}-${habitIdCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function getDefaultColorForCategory(category: HabitCategory): string {
  return (
    HABIT_CATEGORIES.find((meta) => meta.id === category)?.colorHex ?? '#8B7E74'
  );
}

function normalizeCustomDays(customDays?: number[]): number[] {
  if (!Array.isArray(customDays)) return [];
  const unique = new Set<number>();
  for (const day of customDays) {
    if (Number.isInteger(day) && day >= 0 && day <= 6) {
      unique.add(day);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function normalizeCompletedDayKeys(dayKeys: string[]): string[] {
  return Array.from(new Set(dayKeys)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function hasScheduleDays(habit: Pick<HabitItem, 'frequency' | 'customDays'>): boolean {
  if (habit.frequency !== 'custom') return true;
  return normalizeCustomDays(habit.customDays).length > 0;
}

// ---------------------------------------------------------------------------
// Scheduling & CRUD
// ---------------------------------------------------------------------------

export function isHabitScheduledForDay(
  habit: Pick<HabitItem, 'frequency' | 'customDays'>,
  dayKey: string,
): boolean {
  const dow = parseDayKey(dayKey).getDay(); // 0 = Sun, 1 = Mon .. 5 = Fri, 6 = Sat
  switch (habit.frequency) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'weekends':
      return dow === 0 || dow === 6;
    case 'custom':
      return (
        Array.isArray(habit.customDays) && habit.customDays.includes(dow)
      );
    default:
      return true;
  }
}

export function createHabit(
  input: CreateHabitInput,
  nowIso = new Date().toISOString(),
): HabitItem {
  const category: HabitCategory = input.category ?? 'other';
  const frequency: HabitFrequency = input.frequency ?? 'daily';
  const trimmedColor = input.colorHex?.trim();
  const trimmedNote = input.goalNote?.trim();
  const customDays =
    frequency === 'custom' ? normalizeCustomDays(input.customDays) : undefined;

  return {
    id: input.id ?? makeHabitId(),
    title: input.title.trim(),
    category,
    colorHex: trimmedColor || getDefaultColorForCategory(category),
    frequency,
    ...(customDays !== undefined ? { customDays } : {}),
    ...(trimmedNote ? { goalNote: trimmedNote } : {}),
    completedDayKeys: [],
    createdAt: nowIso,
  };
}

export function updateHabit(
  habits: HabitItem[],
  habitId: string,
  patch: UpdateHabitPatch,
): HabitItem[] {
  return habits.map((habit) => {
    if (habit.id !== habitId) return habit;

    const nextCategory = patch.category ?? habit.category;
    const nextFrequency = patch.frequency ?? habit.frequency;
    const nextTitle =
      patch.title !== undefined
        ? patch.title.trim() || habit.title
        : habit.title;
    const nextColor =
      patch.colorHex !== undefined
        ? patch.colorHex.trim() || getDefaultColorForCategory(nextCategory)
        : habit.colorHex;

    let nextCustomDays: number[] | undefined;
    if (nextFrequency === 'custom') {
      nextCustomDays =
        patch.customDays !== undefined
          ? normalizeCustomDays(patch.customDays)
          : normalizeCustomDays(habit.customDays);
    }

    let nextGoalNote: string | undefined;
    if (patch.goalNote !== undefined) {
      const trimmed = patch.goalNote.trim();
      nextGoalNote = trimmed || undefined;
    } else {
      nextGoalNote = habit.goalNote;
    }

    const updated: HabitItem = {
      id: habit.id,
      title: nextTitle,
      category: nextCategory,
      colorHex: nextColor,
      frequency: nextFrequency,
      ...(nextCustomDays !== undefined ? { customDays: nextCustomDays } : {}),
      ...(nextGoalNote !== undefined ? { goalNote: nextGoalNote } : {}),
      completedDayKeys: habit.completedDayKeys,
      createdAt: habit.createdAt,
    };

    return updated;
  });
}

export function deleteHabit(habits: HabitItem[], habitId: string): HabitItem[] {
  return habits.filter((habit) => habit.id !== habitId);
}

export function toggleHabitForDay(
  habits: HabitItem[],
  habitId: string,
  dayKey: string,
): { habits: HabitItem[]; completed: boolean; habit: HabitItem | null } {
  let completed = false;
  let updatedHabit: HabitItem | null = null;

  const nextHabits = habits.map((habit) => {
    if (habit.id !== habitId) return habit;

    const exists = habit.completedDayKeys.includes(dayKey);
    const nextCompletedDayKeys = exists
      ? habit.completedDayKeys.filter((k) => k !== dayKey)
      : normalizeCompletedDayKeys([...habit.completedDayKeys, dayKey]);

    completed = !exists;
    updatedHabit = {
      ...habit,
      completedDayKeys: nextCompletedDayKeys,
    };
    return updatedHabit;
  });

  return {
    habits: updatedHabit ? nextHabits : habits,
    completed,
    habit: updatedHabit,
  };
}

// ---------------------------------------------------------------------------
// Streaks & Summaries
// ---------------------------------------------------------------------------

export function computeHabitStreak(
  habit: HabitItem,
  todayDayKey: string,
): number {
  if (habit.completedDayKeys.length === 0 || !hasScheduleDays(habit)) {
    return 0;
  }

  const completedSet = new Set(habit.completedDayKeys);
  const earliestCompleted = normalizeCompletedDayKeys(habit.completedDayKeys)[0];
  let cursor = todayDayKey;
  let streak = 0;

  for (let steps = 0; steps <= 3660; steps += 1) {
    if (cursor < earliestCompleted) break;

    const scheduled = isHabitScheduledForDay(habit, cursor);
    if (!scheduled) {
      cursor = shiftDayKey(cursor, -1);
      continue;
    }

    if (completedSet.has(cursor)) {
      streak += 1;
      cursor = shiftDayKey(cursor, -1);
      continue;
    }

    // If today is scheduled but not yet completed, gracefully preserve streak
    // through yesterday's most recent scheduled day.
    if (cursor === todayDayKey) {
      cursor = shiftDayKey(cursor, -1);
      continue;
    }

    break;
  }

  return streak;
}

export function computeHabitBestStreak(habit: HabitItem): number {
  if (habit.completedDayKeys.length === 0 || !hasScheduleDays(habit)) {
    return 0;
  }

  const scheduledDone = normalizeCompletedDayKeys(habit.completedDayKeys).filter(
    (dayKey) => isHabitScheduledForDay(habit, dayKey),
  );
  if (scheduledDone.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let i = 1; i < scheduledDone.length; i += 1) {
    const prevKey = scheduledDone[i - 1];
    const nextKey = scheduledDone[i];

    // Check if any scheduled day was missed strictly between prevKey and nextKey.
    // Every repeating weekly schedule with >= 1 active day repeats within 7 days.
    let missedScheduledDay = false;
    let probe = shiftDayKey(prevKey, 1);
    for (let guard = 0; guard < 7 && probe < nextKey; guard += 1) {
      if (isHabitScheduledForDay(habit, probe)) {
        missedScheduledDay = true;
        break;
      }
      probe = shiftDayKey(probe, 1);
    }

    if (missedScheduledDay) {
      current = 1;
    } else {
      current += 1;
      if (current > best) best = current;
    }
  }

  return best;
}

export function getHabitLast7Days(
  habit: HabitItem,
  todayDayKey: string,
): HabitDayStatus[] {
  const completedSet = new Set(habit.completedDayKeys);
  const result: HabitDayStatus[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dayKey = shiftDayKey(todayDayKey, offset);
    result.push({
      dayKey,
      scheduled: isHabitScheduledForDay(habit, dayKey),
      done: completedSet.has(dayKey),
    });
  }

  return result;
}

export function computeTodayHabitsSummary(
  habits: HabitItem[],
  todayDayKey: string,
): TodayHabitsSummary {
  let scheduledToday = 0;
  let completedToday = 0;
  let bestActiveStreak = 0;

  for (const habit of habits) {
    const scheduled = isHabitScheduledForDay(habit, todayDayKey);
    if (scheduled) {
      scheduledToday += 1;
      if (habit.completedDayKeys.includes(todayDayKey)) {
        completedToday += 1;
      }
    }

    const streak = computeHabitStreak(habit, todayDayKey);
    if (streak > bestActiveStreak) {
      bestActiveStreak = streak;
    }
  }

  return {
    scheduledToday,
    completedToday,
    bestActiveStreak,
  };
}

// ---------------------------------------------------------------------------
// Idempotent Fish Reward Engine
// ---------------------------------------------------------------------------

/**
 * Counts distinct habits completed on a given dayKey.
 */
export function countCompletedHabitsOnDay(
  habits: readonly HabitItem[],
  dayKey: string,
): number {
  const seen = new Set<string>();
  for (const habit of habits) {
    if (!seen.has(habit.id) && habit.completedDayKeys.includes(dayKey)) {
      seen.add(habit.id);
    }
  }
  return seen.size;
}

/**
 * Estimates the next-day habit fish reward for a given number of completed habits.
 * Returns 0 when no habits are completed; otherwise strictly clamped to [3, 10].
 */
export function computeDayHabitRewardEstimate(completedCount: number): number {
  if (!Number.isFinite(completedCount) || completedCount <= 0) {
    return 0;
  }
  return Math.min(
    HABIT_DAY_MAX_REWARD,
    Math.max(HABIT_DAY_MIN_REWARD, completedCount + 2),
  );
}

/**
 * Settles completed habit days strictly before `todayDayKey` and streak milestones
 * evaluated as of yesterday (`shiftDayKey(todayDayKey, -1)`).
 * Fully idempotent via `rewardedKeys`.
 */
export function settlePendingHabitRewards(
  habits: readonly HabitItem[],
  todayDayKey: string,
  rewardedKeys: Record<string, true>,
): HabitSettlementResult {
  const pendingDaySet = new Set<string>();
  for (const habit of habits) {
    for (const dayKey of habit.completedDayKeys) {
      if (dayKey < todayDayKey && !rewardedKeys[`habit-day:${dayKey}`]) {
        pendingDaySet.add(dayKey);
      }
    }
  }

  const pendingDays = Array.from(pendingDaySet).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );

  const nextKeys: Record<string, true> = { ...rewardedKeys };
  const settledDays: string[] = [];
  let dayFish = 0;

  for (const dayKey of pendingDays) {
    const completedCount = countCompletedHabitsOnDay(habits, dayKey);
    const reward = computeDayHabitRewardEstimate(completedCount);
    if (reward > 0) {
      dayFish += reward;
      settledDays.push(dayKey);
      nextKeys[`habit-day:${dayKey}`] = true;
    }
  }

  const yesterdayDayKey = shiftDayKey(todayDayKey, -1);
  let milestoneFish = 0;
  for (const habit of habits) {
    const streak = computeHabitStreak(habit, yesterdayDayKey);
    for (const entry of HABIT_STREAK_MILESTONES) {
      const milestoneKey = `${habit.id}:streak:${entry.days}`;
      if (streak >= entry.days && !nextKeys[milestoneKey]) {
        nextKeys[milestoneKey] = true;
        milestoneFish += entry.fish;
      }
    }
  }

  const fishAwarded = dayFish + milestoneFish;
  return {
    fishAwarded,
    dayFish,
    milestoneFish,
    settledDays,
    updatedRewardedKeys: fishAwarded > 0 ? nextKeys : rewardedKeys,
  };
}

/** @deprecated Use settlePendingHabitRewards for next-day idempotent settlement. */
export function computeHabitReward(
  habit: HabitItem,
  dayKey: string,
  completed: boolean,
  todayDayKey: string,
  rewardedKeys: Record<string, true>,
): HabitRewardOutcome {
  if (!completed) {
    return {
      completed: false,
      fishAwarded: 0,
      updatedRewardedKeys: rewardedKeys,
    };
  }

  const nextKeys: Record<string, true> = { ...rewardedKeys };
  let fishAwarded = 0;
  let milestone: number | undefined;

  const dailyKey = `${habit.id}:${dayKey}`;
  if (!nextKeys[dailyKey]) {
    nextKeys[dailyKey] = true;
    fishAwarded += HABIT_DAILY_REWARD;
  }

  const streak = computeHabitStreak(habit, todayDayKey);
  for (const entry of HABIT_STREAK_MILESTONES) {
    const milestoneKey = `${habit.id}:streak:${entry.days}`;
    if (streak >= entry.days && !nextKeys[milestoneKey]) {
      nextKeys[milestoneKey] = true;
      fishAwarded += entry.fish;
      milestone = entry.days;
    }
  }

  return {
    completed: true,
    fishAwarded,
    ...(milestone !== undefined ? { milestone } : {}),
    updatedRewardedKeys: fishAwarded > 0 ? nextKeys : rewardedKeys,
  };
}

export function computeSalahReward(
  dayKey: string,
  prayer: PrayerName,
  newStatus: PrayerStatus,
  dayLogAfter: DaySalahLog,
  rewardedKeys: Record<string, true>,
): SalahRewardOutcome {
  if (newStatus !== 'prayed' && newStatus !== 'late') {
    return {
      fishAwarded: 0,
      allFiveBonus: false,
      updatedRewardedKeys: rewardedKeys,
    };
  }

  const nextKeys: Record<string, true> = { ...rewardedKeys };
  let fishAwarded = 0;
  let allFiveBonus = false;

  const prayerKey = `${dayKey}:${prayer}`;
  if (!nextKeys[prayerKey]) {
    nextKeys[prayerKey] = true;
    fishAwarded += SALAH_PRAYER_REWARD;
  }

  const allFiveKey = `${dayKey}:ALL5`;
  if (getDaySalahCount(dayLogAfter) === 5 && !nextKeys[allFiveKey]) {
    nextKeys[allFiveKey] = true;
    fishAwarded += SALAH_ALL_FIVE_BONUS;
    allFiveBonus = true;
  }

  return {
    fishAwarded,
    allFiveBonus,
    updatedRewardedKeys: fishAwarded > 0 ? nextKeys : rewardedKeys,
  };
}
