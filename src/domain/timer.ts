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

export function calculateSessionReward(
  durationSeconds: number,
  mode: TimerMode,
  nextStreak: number,
  isFirstFocusToday: boolean,
): RewardSummary {
  const minutes = Math.max(1, Math.round(durationSeconds / 60));

  if (mode === 'break') {
    const baseFish = Math.max(1, Math.min(3, Math.floor(minutes / 2)));
    return {
      baseFish,
      streakBonus: 0,
      firstTodayBonus: 0,
      totalFish: baseFish,
      newStreak: nextStreak,
      minutesAdded: 0,
    };
  }

  let baseFish: number;
  if (minutes <= 1) {
    baseFish = 1;
  } else if (minutes < 45) {
    baseFish = minutes;
  } else {
    baseFish = Math.round(minutes * 1.07);
  }

  // Only award daily/streak bonuses for full focus sessions (>= 5m) so 1m sprints stay strictly 1 fish
  const earnsBonuses = minutes >= 5;
  const streakBonus = earnsBonuses && nextStreak >= 2 ? Math.min(15, nextStreak * 2) : 0;
  const firstTodayBonus = earnsBonuses && isFirstFocusToday ? 5 : 0;
  const totalFish = baseFish + streakBonus + firstTodayBonus;

  return {
    baseFish,
    streakBonus,
    firstTodayBonus,
    totalFish,
    newStreak: nextStreak,
    minutesAdded: minutes,
  };
}
