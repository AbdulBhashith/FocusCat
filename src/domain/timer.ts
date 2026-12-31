import type { RewardSummary, TimerMode, TimerStatus } from './types';

export function computeRemainingSeconds(
  endTimeMs: number | null,
  fallbackRemainingSeconds: number,
  nowMs: number,
  status: TimerStatus,
): number {
  if (status === 'running' && endTimeMs !== null) {
    return Math.max(0, Math.ceil((endTimeMs - nowMs) / 1000));
  }
  return Math.max(0, Math.ceil(fallbackRemainingSeconds));
}

export function computeElapsedSeconds(
  totalSeconds: number,
  endTimeMs: number | null,
  fallbackRemainingSeconds: number,
  nowMs: number,
  status: TimerStatus,
): number {
  const remaining = computeRemainingSeconds(
    endTimeMs,
    fallbackRemainingSeconds,
    nowMs,
    status,
  );
  return Math.max(0, Math.min(totalSeconds, totalSeconds - remaining));
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeProgress(totalSeconds: number, remainingSeconds: number): number {
  if (totalSeconds <= 0) return 0;
  const elapsed = totalSeconds - Math.max(0, remainingSeconds);
  return Math.min(1, Math.max(0, elapsed / totalSeconds));
}

/**
 * Strict, exact reward rule based on ACTUAL elapsed seconds (never planned timer length):
 * - Under 60 seconds elapsed -> 0 fish, 0 bonuses, 0 minutes added (no reward!)
 * - Focus mode -> Math.floor(elapsedSeconds / 60) fish strictly (e.g. 15m stopped at 10m = 10 fish;
 *   23m stopped at 10m = 10 fish; 1m completed = 1 fish; 1m stopped at 30s = 0 fish).
 * - Break mode -> Math.min(2, Math.floor(completedMinutes / 2)) rest reward.
 */
export function calculateSessionReward(
  elapsedSeconds: number,
  mode: TimerMode,
  nextStreak: number,
  isFirstFocusToday: boolean,
): RewardSummary {
  const completedMinutes = Math.floor(Math.max(0, elapsedSeconds) / 60);

  if (completedMinutes < 1) {
    return {
      baseFish: 0,
      streakBonus: 0,
      firstTodayBonus: 0,
      totalFish: 0,
      newStreak: nextStreak,
      minutesAdded: 0,
    };
  }

  if (mode === 'break') {
    const baseFish = Math.min(2, Math.floor(completedMinutes / 2));
    return {
      baseFish,
      streakBonus: 0,
      firstTodayBonus: 0,
      totalFish: baseFish,
      newStreak: nextStreak,
      minutesAdded: 0,
    };
  }

  // Exact rule: 1 completed focus minute = 1 fish
  const baseFish = completedMinutes;

  // Daily/streak bonuses only on full focus sessions (>= 5 completed mins)
  const earnsBonuses = completedMinutes >= 5;
  const streakBonus = earnsBonuses && nextStreak >= 2 ? Math.min(15, nextStreak * 2) : 0;
  const firstTodayBonus = earnsBonuses && isFirstFocusToday ? 5 : 0;
  const totalFish = baseFish + streakBonus + firstTodayBonus;

  return {
    baseFish,
    streakBonus,
    firstTodayBonus,
    totalFish,
    newStreak: nextStreak,
    minutesAdded: completedMinutes,
  };
}
