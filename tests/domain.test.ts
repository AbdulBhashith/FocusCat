import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { STARTER_FISH } from '../src/domain/catalog';
import {
  completeSession,
  createInitialState,
  customizeCat,
  getTodaySummary,
  petGardenCat,
  purchaseShopItem,
  selectActiveCat,
  sendCatToGarden,
  toggleGardenItemPlaced,
  unlockCat,
} from '../src/domain/economy';
import { deserializeState, serializeState } from '../src/domain/storage';
import {
  calculateSessionReward,
  computeProgress,
  computeRemainingSeconds,
  formatClock,
} from '../src/domain/timer';

describe('timer helpers', () => {
  it('formats MM:SS accurately and clamps negatives', () => {
    assert.equal(formatClock(1500), '25:00');
    assert.equal(formatClock(65), '01:05');
    assert.equal(formatClock(0), '00:00');
    assert.equal(formatClock(-12), '00:00');
  });

  it('computes progress within [0, 1]', () => {
    assert.equal(computeProgress(100, 100), 0);
    assert.equal(computeProgress(100, 25), 0.75);
    assert.equal(computeProgress(100, 0), 1);
    assert.equal(computeProgress(0, 0), 0);
  });

  it('anchors running timer remaining seconds to endTimeMs', () => {
    assert.equal(computeRemainingSeconds(110_000, 99, 100_000, 'running'), 10);
    assert.equal(computeRemainingSeconds(99_000, 5, 100_000, 'running'), 0);
    assert.equal(computeRemainingSeconds(110_000, 42, 100_000, 'paused'), 42);
  });

  it('calculates focus and break rewards cleanly', () => {
    const firstFocus = calculateSessionReward(25 * 60, 'focus', 1, true);
    assert.equal(firstFocus.baseFish, 25);
    assert.equal(firstFocus.firstTodayBonus, 5);
    assert.equal(firstFocus.streakBonus, 0);
    assert.equal(firstFocus.totalFish, 30);

    const streakFocus = calculateSessionReward(25 * 60, 'focus', 3, true);
    assert.equal(streakFocus.streakBonus, 6);
    assert.equal(streakFocus.totalFish, 36);

    const breakReward = calculateSessionReward(5 * 60, 'break', 3, false);
    assert.equal(breakReward.minutesAdded, 0);
    assert.equal(breakReward.streakBonus, 0);
    assert.equal(breakReward.baseFish, 2);

    const oneMinSprint = calculateSessionReward(60, 'focus', 3, true);
    assert.equal(oneMinSprint.baseFish, 1);
    assert.equal(oneMinSprint.streakBonus, 0);
    assert.equal(oneMinSprint.firstTodayBonus, 0);
    assert.equal(oneMinSprint.totalFish, 1);
  });
});

describe('economy & gamification', () => {
  it('initializes with starter cat Mochi and starter fish', () => {
    const state = createInitialState('2026-12-30T10:00:00.000Z');
    assert.equal(state.fish, STARTER_FISH);
    assert.equal(state.activeCatId, 'mochi');
    assert.equal(state.cats.mochi?.inGarden, true);
    assert.equal(state.cats.yuzu, undefined);
  });

  it('unlocks a cat, deducts fish, and refuses duplicates or insufficient balance', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    const failExpensive = unlockCat(state, 'pudding');
    assert.equal(failExpensive.ok, false);
    assert.equal(failExpensive.state.fish, STARTER_FISH);

    const okYuzu = unlockCat(state, 'yuzu', '2026-12-30T10:05:00.000Z');
    assert.equal(okYuzu.ok, true);
    state = okYuzu.state;
    assert.equal(state.fish, STARTER_FISH - 30);
    assert.equal(state.activeCatId, 'yuzu');
    assert.equal(state.cats.yuzu?.inGarden, true);

    const dup = unlockCat(state, 'yuzu');
    assert.equal(dup.ok, false);
  });

  it('requires owning an accessory before equipping it and allows collar changes', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    const unowned = customizeCat(state, 'mochi', { accessoryId: 'acc-crown' });
    assert.equal(unowned.ok, false);

    const bought = purchaseShopItem(state, 'acc-bowtie');
    assert.equal(bought.ok, true);
    state = bought.state;
    assert.equal(state.fish, STARTER_FISH - 15);

    const equipped = customizeCat(state, 'mochi', {
      accessoryId: 'acc-bowtie',
      collarColorId: 'sage',
      nickname: 'Mochi Bean',
    });
    assert.equal(equipped.ok, true);
    assert.equal(equipped.state.cats.mochi?.accessoryId, 'acc-bowtie');
    assert.equal(equipped.state.cats.mochi?.collarColorId, 'sage');
    assert.equal(equipped.state.cats.mochi?.nickname, 'Mochi Bean');
  });

  it('auto-places purchased toys and decorations in the garden and allows toggling', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    const bought = purchaseShopItem(state, 'toy-yarn');
    assert.equal(bought.ok, true);
    state = bought.state;
    assert.equal(state.placedGardenItems.includes('toy-yarn'), true);

    const toggledOff = toggleGardenItemPlaced(state, 'toy-yarn');
    assert.equal(toggledOff.ok, true);
    assert.equal(toggledOff.state.placedGardenItems.includes('toy-yarn'), false);

    const accessoryToggle = toggleGardenItemPlaced(
      purchaseShopItem(state, 'acc-bowtie').state,
      'acc-bowtie',
    );
    assert.equal(accessoryToggle.ok, false);
  });

  it('handles streak rollover across days and awards today summary', () => {
    let state = createInitialState('2026-12-29T10:00:00.000Z');
    const day1 = completeSession(state, {
      taskName: 'Study notes',
      durationSeconds: 25 * 60,
      mode: 'focus',
      nowIso: '2026-12-29T12:00:00.000Z',
    });
    state = day1.state;
    assert.equal(state.streak, 1);
    assert.equal(day1.celebration.reward.firstTodayBonus, 5);

    const day1Second = completeSession(state, {
      taskName: 'Read chapter 3',
      durationSeconds: 15 * 60,
      mode: 'focus',
      nowIso: '2026-12-29T14:00:00.000Z',
    });
    state = day1Second.state;
    assert.equal(state.streak, 1);
    assert.equal(day1Second.celebration.reward.firstTodayBonus, 0);

    const day2 = completeSession(state, {
      taskName: 'Write outline',
      durationSeconds: 25 * 60,
      mode: 'focus',
      nowIso: '2026-12-30T09:00:00.000Z',
    });
    state = day2.state;
    assert.equal(state.streak, 2);
    assert.equal(day2.celebration.reward.streakBonus, 4);
    assert.equal(day2.celebration.reward.firstTodayBonus, 5);

    const sent = sendCatToGarden(state, 'mochi', '2026-12-30T09:01:00.000Z');
    assert.equal(sent.state.lastCelebration?.sentToGarden, true);

    const petted = petGardenCat(sent.state, 'mochi', '2026-12-30T09:02:00.000Z');
    assert.equal(petted.state.cats.mochi!.affection, sent.state.cats.mochi!.affection + 1);

    const summary = getTodaySummary(state, '2026-12-30T18:00:00.000Z');
    assert.equal(summary.sessionsToday, 1);
    assert.equal(summary.minutesToday, 25);

    const switchFail = selectActiveCat(state, 'taro');
    assert.equal(switchFail.ok, false);
  });
});

describe('storage serialization', () => {
  it('round-trips valid state and recovers safely from corrupt JSON', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    state = unlockCat(state, 'yuzu', '2026-12-30T10:01:00.000Z').state;
    state = purchaseShopItem(state, 'toy-yarn').state;

    const restored = deserializeState(serializeState(state), '2026-12-30T11:00:00.000Z');
    assert.equal(restored.fish, state.fish);
    assert.equal(restored.cats.yuzu?.id, 'yuzu');
    assert.equal(restored.placedGardenItems.includes('toy-yarn'), true);

    const corrupt = deserializeState('{broken json', '2026-12-30T11:00:00.000Z');
    assert.equal(corrupt.activeCatId, 'mochi');
    assert.equal(corrupt.fish, STARTER_FISH);
    assert.equal(corrupt.themeId, 'warm-oat');
    assert.equal(corrupt.appearance, 'day');

    const themed = deserializeState(
      serializeState({ ...state, themeId: 'matcha', appearance: 'night' }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(themed.themeId, 'matcha');
    assert.equal(themed.appearance, 'night');

    const invalidTheme = deserializeState(
      JSON.stringify({ themeId: 'unknown-theme', appearance: 'dawn' }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(invalidTheme.themeId, 'warm-oat');
    assert.equal(invalidTheme.appearance, 'day');
    assert.equal(invalidTheme.soundEnabled, true);

    const muted = deserializeState(
      serializeState({ ...state, soundEnabled: false }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(muted.soundEnabled, false);
  });
});
