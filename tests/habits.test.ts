import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PRAYER_META,
  createEmptyDaySalah,
  setPrayerStatus,
  type DaySalahLog,
} from '../src/domain/deen';
import {
  HABIT_CATEGORIES,
  HABIT_DAILY_REWARD,
  HABIT_STARTER_SUGGESTIONS,
  HABIT_STREAK_MILESTONES,
  SALAH_ALL_FIVE_BONUS,
  SALAH_PRAYER_REWARD,
  computeHabitBestStreak,
  computeHabitReward,
  computeHabitStreak,
  computeSalahReward,
  computeTodayHabitsSummary,
  createHabit,
  deleteHabit,
  getHabitLast7Days,
  isHabitScheduledForDay,
  toggleHabitForDay,
  updateHabit,
} from '../src/domain/habits';
import { shiftDayKey } from '../src/domain/notes';

describe('habits metadata & CRUD', () => {
  it('provides 6 categories and 6 starter suggestions', () => {
    assert.equal(HABIT_CATEGORIES.length, 6);
    assert.equal(HABIT_STARTER_SUGGESTIONS.length, 6);
    assert.deepEqual(
      HABIT_STARTER_SUGGESTIONS.map((s) => s.title),
      [
        'Drink Water',
        'Read 20 min',
        'Walk 30 min',
        'Journal',
        'Stretch',
        'No Social Media',
      ],
    );
    assert.equal(HABIT_DAILY_REWARD, 3);
    assert.equal(SALAH_PRAYER_REWARD, 2);
    assert.equal(SALAH_ALL_FIVE_BONUS, 5);
    assert.deepEqual(HABIT_STREAK_MILESTONES, [
      { days: 7, fish: 10 },
      { days: 30, fish: 25 },
      { days: 100, fish: 50 },
    ]);
  });

  it('creates, updates, toggles, and deletes habits cleanly', () => {
    const h = createHabit(
      {
        id: 'h1',
        title: '  Drink Water  ',
        category: 'health',
        frequency: 'daily',
        goalNote: '  8 glasses  ',
      },
      '2026-06-01T08:00:00.000Z',
    );
    assert.equal(h.title, 'Drink Water');
    assert.equal(h.colorHex, '#5FA87A');
    assert.equal(h.goalNote, '8 glasses');
    assert.deepEqual(h.completedDayKeys, []);

    let habits = [h];
    habits = updateHabit(habits, 'h1', {
      title: '  Hydrate  ',
      category: 'mind',
      frequency: 'custom',
      customDays: [5, 1, 3, 1, 9],
      goalNote: '  ',
    });
    assert.equal(habits[0].title, 'Hydrate');
    assert.equal(habits[0].category, 'mind');
    assert.deepEqual(habits[0].customDays, [1, 3, 5]);
    assert.equal(habits[0].goalNote, undefined);

    const on = toggleHabitForDay(habits, 'h1', '2026-06-01');
    assert.equal(on.completed, true);
    assert.deepEqual(on.habit?.completedDayKeys, ['2026-06-01']);

    const off = toggleHabitForDay(on.habits, 'h1', '2026-06-01');
    assert.equal(off.completed, false);
    assert.deepEqual(off.habit?.completedDayKeys, []);

    const deleted = deleteHabit(off.habits, 'h1');
    assert.equal(deleted.length, 0);
  });
});

describe('habit scheduling', () => {
  // 2026-06-01 = Mon (1), 2026-06-05 = Fri (5), 2026-06-06 = Sat (6), 2026-06-07 = Sun (0)
  it('evaluates daily, weekdays, weekends, and custom schedules', () => {
    const daily = createHabit({ title: 'Daily', frequency: 'daily' });
    const weekdays = createHabit({ title: 'Work', frequency: 'weekdays' });
    const weekends = createHabit({ title: 'Rest', frequency: 'weekends' });
    const custom = createHabit({
      title: 'Gym',
      frequency: 'custom',
      customDays: [1, 3, 5],
    });

    assert.equal(isHabitScheduledForDay(daily, '2026-06-06'), true);
    assert.equal(isHabitScheduledForDay(weekdays, '2026-06-01'), true); // Mon
    assert.equal(isHabitScheduledForDay(weekdays, '2026-06-05'), true); // Fri
    assert.equal(isHabitScheduledForDay(weekdays, '2026-06-06'), false); // Sat
    assert.equal(isHabitScheduledForDay(weekdays, '2026-06-07'), false); // Sun

    assert.equal(isHabitScheduledForDay(weekends, '2026-06-05'), false); // Fri
    assert.equal(isHabitScheduledForDay(weekends, '2026-06-06'), true); // Sat
    assert.equal(isHabitScheduledForDay(weekends, '2026-06-07'), true); // Sun

    assert.equal(isHabitScheduledForDay(custom, '2026-06-01'), true); // Mon
    assert.equal(isHabitScheduledForDay(custom, '2026-06-02'), false); // Tue
    assert.equal(isHabitScheduledForDay(custom, '2026-06-03'), true); // Wed
    assert.equal(isHabitScheduledForDay(custom, '2026-06-05'), true); // Fri
  });
});

describe('habit streaks & summaries', () => {
  it('computes active streak for today completed, yesterday-only preserved, and gaps', () => {
    const base = createHabit({ id: 'd1', title: 'Read', frequency: 'daily' });

    const doneToday = {
      ...base,
      completedDayKeys: ['2026-06-08', '2026-06-09', '2026-06-10'],
    };
    assert.equal(computeHabitStreak(doneToday, '2026-06-10'), 3);

    // Today not completed yet -> streak preserved from yesterday
    const yesterdayOnly = {
      ...base,
      completedDayKeys: ['2026-06-08', '2026-06-09'],
    };
    assert.equal(computeHabitStreak(yesterdayOnly, '2026-06-10'), 2);

    // Missed yesterday -> streak resets to 0
    const gap = {
      ...base,
      completedDayKeys: ['2026-06-07', '2026-06-08'],
    };
    assert.equal(computeHabitStreak(gap, '2026-06-10'), 0);
  });

  it('skips unscheduled weekend days without breaking weekday streaks', () => {
    // 2026-06-04 Thu, 2026-06-05 Fri, (Sat 06, Sun 07 skipped), 2026-06-08 Mon
    const weekdays = createHabit({
      id: 'w1',
      title: 'Deep Work',
      frequency: 'weekdays',
    });
    const habit = {
      ...weekdays,
      completedDayKeys: ['2026-06-04', '2026-06-05', '2026-06-08'],
    };

    assert.equal(computeHabitStreak(habit, '2026-06-08'), 3);
    // On Sunday (unscheduled), streak from Fri+Thu is still 2
    assert.equal(
      computeHabitStreak(
        { ...weekdays, completedDayKeys: ['2026-06-04', '2026-06-05'] },
        '2026-06-07',
      ),
      2,
    );
    // On Monday before checking off, streak from Fri+Thu is gracefully preserved
    assert.equal(
      computeHabitStreak(
        { ...weekdays, completedDayKeys: ['2026-06-04', '2026-06-05'] },
        '2026-06-08',
      ),
      2,
    );
    // Empty custom schedule never produces phantom streaks
    const emptyCustom = {
      ...createHabit({ id: 'c0', title: 'Empty', frequency: 'custom', customDays: [] }),
      completedDayKeys: ['2026-06-08'],
    };
    assert.equal(computeHabitStreak(emptyCustom, '2026-06-08'), 0);
    assert.equal(computeHabitBestStreak(emptyCustom), 0);
  });

  it('computes best streak across historical runs accounting for scheduled days', () => {
    const weekdays = {
      ...createHabit({ id: 'w2', title: 'Standup', frequency: 'weekdays' }),
      completedDayKeys: [
        // Run of 4 scheduled days spanning a weekend: Thu, Fri, Mon, Tue
        '2026-05-07',
        '2026-05-08',
        '2026-05-11',
        '2026-05-12',
        // Missed Wed 2026-05-13 -> resets
        // Run of 2 scheduled days: Thu, Fri
        '2026-05-14',
        '2026-05-15',
      ],
    };
    assert.equal(computeHabitBestStreak(weekdays), 4);
  });

  it('builds last-7-days strip and today summary', () => {
    const h1 = {
      ...createHabit({ id: 'h1', title: 'Walk', frequency: 'daily' }),
      completedDayKeys: ['2026-06-08', '2026-06-09', '2026-06-10'],
    };
    const h2 = {
      ...createHabit({ id: 'h2', title: 'Weekend Run', frequency: 'weekends' }),
      completedDayKeys: ['2026-06-06', '2026-06-07'],
    };

    const strip = getHabitLast7Days(h2, '2026-06-10');
    assert.equal(strip.length, 7);
    assert.equal(strip[0].dayKey, '2026-06-04');
    assert.equal(strip[6].dayKey, '2026-06-10');
    assert.deepEqual(
      strip.find((d) => d.dayKey === '2026-06-06'),
      { dayKey: '2026-06-06', scheduled: true, done: true },
    );
    assert.deepEqual(
      strip.find((d) => d.dayKey === '2026-06-10'),
      { dayKey: '2026-06-10', scheduled: false, done: false },
    );

    const summary = computeTodayHabitsSummary([h1, h2], '2026-06-10');
    assert.deepEqual(summary, {
      scheduledToday: 1,
      completedToday: 1,
      bestActiveStreak: 3,
    });
  });
});

describe('idempotent habit rewards', () => {
  it('awards +3 once per habit/day and does not re-award on toggle off/on', () => {
    let habits = [createHabit({ id: 'h1', title: 'Journal', frequency: 'daily' })];
    let rewarded: Record<string, true> = {};

    // First completion grants +3
    const first = toggleHabitForDay(habits, 'h1', '2026-06-10');
    habits = first.habits;
    const r1 = computeHabitReward(
      first.habit!,
      '2026-06-10',
      first.completed,
      '2026-06-10',
      rewarded,
    );
    rewarded = r1.updatedRewardedKeys;
    assert.equal(r1.fishAwarded, 3);
    assert.equal(r1.milestone, undefined);

    // Toggle off grants 0
    const off = toggleHabitForDay(habits, 'h1', '2026-06-10');
    habits = off.habits;
    const rOff = computeHabitReward(
      off.habit!,
      '2026-06-10',
      off.completed,
      '2026-06-10',
      rewarded,
    );
    rewarded = rOff.updatedRewardedKeys;
    assert.equal(rOff.fishAwarded, 0);

    // Toggle back on grants 0 (idempotent!)
    const onAgain = toggleHabitForDay(habits, 'h1', '2026-06-10');
    habits = onAgain.habits;
    const r2 = computeHabitReward(
      onAgain.habit!,
      '2026-06-10',
      onAgain.completed,
      '2026-06-10',
      rewarded,
    );
    assert.equal(r2.fishAwarded, 0);
    assert.equal(r2.milestone, undefined);
  });

  it('awards 7-day streak milestone (+10) exactly once', () => {
    const today = '2026-06-10';
    const prior6 = Array.from({ length: 6 }, (_, i) =>
      shiftDayKey(today, -(6 - i)),
    );
    const habit = {
      ...createHabit({ id: 'h7', title: 'Stretch', frequency: 'daily' }),
      completedDayKeys: [...prior6, today],
    };

    const first = computeHabitReward(habit, today, true, today, {});
    assert.equal(first.fishAwarded, HABIT_DAILY_REWARD + 10);
    assert.equal(first.milestone, 7);

    // Re-checking after toggle off/on gives 0 and no duplicate milestone
    const second = computeHabitReward(
      habit,
      today,
      true,
      today,
      first.updatedRewardedKeys,
    );
    assert.equal(second.fishAwarded, 0);
    assert.equal(second.milestone, undefined);
  });
});

describe('idempotent salah rewards', () => {
  it('awards +2 per prayer once, +5 bonus once on all 5 (15 total), ignores qada/pending', () => {
    const dayKey = '2026-06-10';
    let salahByDay: Record<string, DaySalahLog> = {};
    let rewarded: Record<string, true> = {};
    let totalFish = 0;

    // qada & pending grant 0 fish and never consume reward keys
    salahByDay = setPrayerStatus(salahByDay, dayKey, 'fajr', 'qada');
    const qadaRes = computeSalahReward(
      dayKey,
      'fajr',
      'qada',
      salahByDay[dayKey] ?? createEmptyDaySalah(),
      rewarded,
    );
    assert.equal(qadaRes.fishAwarded, 0);
    assert.equal(qadaRes.allFiveBonus, false);
    rewarded = qadaRes.updatedRewardedKeys;

    salahByDay = setPrayerStatus(salahByDay, dayKey, 'fajr', 'pending');
    const pendingRes = computeSalahReward(
      dayKey,
      'fajr',
      'pending',
      salahByDay[dayKey] ?? createEmptyDaySalah(),
      rewarded,
    );
    assert.equal(pendingRes.fishAwarded, 0);
    assert.equal(pendingRes.allFiveBonus, false);
    rewarded = pendingRes.updatedRewardedKeys;

    // Complete first 4 prayers (mix of prayed & late)
    const statuses: ('prayed' | 'late')[] = ['prayed', 'late', 'prayed', 'prayed'];
    for (let i = 0; i < 4; i += 1) {
      const prayer = PRAYER_META[i].name;
      const status = statuses[i];
      salahByDay = setPrayerStatus(salahByDay, dayKey, prayer, status);
      const res = computeSalahReward(
        dayKey,
        prayer,
        status,
        salahByDay[dayKey],
        rewarded,
      );
      assert.equal(res.fishAwarded, 2);
      assert.equal(res.allFiveBonus, false);
      totalFish += res.fishAwarded;
      rewarded = res.updatedRewardedKeys;
    }

    // Marking 5th prayer qada must NOT trigger ALL5 bonus
    salahByDay = setPrayerStatus(salahByDay, dayKey, 'isha', 'qada');
    const ishaQada = computeSalahReward(
      dayKey,
      'isha',
      'qada',
      salahByDay[dayKey],
      rewarded,
    );
    assert.equal(ishaQada.fishAwarded, 0);
    assert.equal(ishaQada.allFiveBonus, false);

    // Mark 5th prayer prayed -> +2 prayer + +5 ALL5 bonus = +7 (total 15)
    salahByDay = setPrayerStatus(salahByDay, dayKey, 'isha', 'prayed');
    const ishaRes = computeSalahReward(
      dayKey,
      'isha',
      'prayed',
      salahByDay[dayKey],
      rewarded,
    );
    assert.equal(ishaRes.fishAwarded, 7);
    assert.equal(ishaRes.allFiveBonus, true);
    totalFish += ishaRes.fishAwarded;
    rewarded = ishaRes.updatedRewardedKeys;
    assert.equal(totalFish, 15);

    // Toggle off and back on -> 0 fish, no bonus!
    salahByDay = setPrayerStatus(salahByDay, dayKey, 'isha', 'pending');
    const offRes = computeSalahReward(
      dayKey,
      'isha',
      'pending',
      salahByDay[dayKey],
      rewarded,
    );
    assert.equal(offRes.fishAwarded, 0);

    salahByDay = setPrayerStatus(salahByDay, dayKey, 'isha', 'prayed');
    const replayRes = computeSalahReward(
      dayKey,
      'isha',
      'prayed',
      salahByDay[dayKey],
      rewarded,
    );
    assert.equal(replayRes.fishAwarded, 0);
    assert.equal(replayRes.allFiveBonus, false);
  });
});
