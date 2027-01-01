import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BREAK_PRESETS, CAT_MAP, SHOP_MAP, STARTER_FISH, TIMER_PRESETS } from '../src/domain/catalog';
import {
  clearAllSessions,
  completeSession,
  computeCatVitality,
  createInitialState,
  customizeCat,
  deleteSession,
  feedCat,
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
  computeElapsedSeconds,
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

  it('enforces strict 1 focus minute = 1 fish across all durations', () => {
    const oneMin = calculateSessionReward(60, 'focus', 3, true);
    assert.equal(oneMin.baseFish, 1);
    assert.equal(oneMin.streakBonus, 0);
    assert.equal(oneMin.firstTodayBonus, 0);
    assert.equal(oneMin.totalFish, 1);

    const fortyFive = calculateSessionReward(45 * 60, 'focus', 1, false);
    assert.equal(fortyFive.baseFish, 45);
    assert.equal(fortyFive.totalFish, 45);

    const firstFocus = calculateSessionReward(25 * 60, 'focus', 1, true);
    assert.equal(firstFocus.baseFish, 25);
    assert.equal(firstFocus.firstTodayBonus, 5);
    assert.equal(firstFocus.totalFish, 30);

    const streakFocus = calculateSessionReward(25 * 60, 'focus', 3, true);
    assert.equal(streakFocus.streakBonus, 6);
    assert.equal(streakFocus.totalFish, 36);

    const breakReward = calculateSessionReward(5 * 60, 'break', 3, false);
    assert.equal(breakReward.minutesAdded, 0);
    assert.equal(breakReward.baseFish, 2);

    // Presets must be focus-only ordered 45m, 25m, 15m, 5m (no 1m chip)
    assert.deepEqual(
      TIMER_PRESETS.map((p) => p.label),
      ['45m', '25m', '15m', '5m'],
    );
    assert.equal(TIMER_PRESETS.every((p) => p.mode === 'focus'), true);

    // Regression check: 5m focus preset matches custom 5m focus (5 fish, NOT 2!)
    const focus5Preset = TIMER_PRESETS.find((p) => p.id === 'focus-5');
    assert.ok(focus5Preset);
    assert.equal(focus5Preset.mode, 'focus');
    assert.equal(focus5Preset.fishHint, 5);
    const focus5Reward = calculateSessionReward(focus5Preset.minutes * 60, focus5Preset.mode, 1, false);
    assert.equal(focus5Reward.baseFish, 5);
    assert.equal(focus5Reward.totalFish, 5);
    assert.equal(BREAK_PRESETS.every((p) => p.mode === 'break'), true);

    // Early finish cases explicitly reported by users:
    // 1. 15m timer completed at 10m -> 10 fish only (no bonuses!)
    const tenMinElapsed = computeElapsedSeconds(15 * 60, null, 5 * 60, 0, 'paused');
    assert.equal(tenMinElapsed, 10 * 60);
    const early15 = calculateSessionReward(tenMinElapsed, 'focus', 1, false);
    assert.equal(early15.baseFish, 10);
    assert.equal(early15.totalFish, 10);

    // 2. 1m timer completed at 30s -> 0 fish reward!
    const thirtySecElapsed = computeElapsedSeconds(60, null, 30, 0, 'paused');
    assert.equal(thirtySecElapsed, 30);
    const early1m = calculateSessionReward(thirtySecElapsed, 'focus', 3, true);
    assert.equal(early1m.baseFish, 0);
    assert.equal(early1m.streakBonus, 0);
    assert.equal(early1m.firstTodayBonus, 0);
    assert.equal(early1m.totalFish, 0);
    assert.equal(early1m.minutesAdded, 0);

    // 3. 23m timer completed at 10m -> 10 fish only!
    const early23Elapsed = computeElapsedSeconds(23 * 60, null, 13 * 60, 0, 'paused');
    assert.equal(early23Elapsed, 10 * 60);
    const early23 = calculateSessionReward(early23Elapsed, 'focus', 1, false);
    assert.equal(early23.baseFish, 10);
    assert.equal(early23.totalFish, 10);
  });
});

describe('economy, naming & long-term progression', () => {
  it('initializes with starter cat Mochi, starter fish, and welcome Warm Milk', () => {
    const state = createInitialState('2026-12-30T10:00:00.000Z');
    assert.equal(state.fish, STARTER_FISH);
    assert.equal(state.activeCatId, 'mochi');
    assert.equal(state.cats.mochi?.inGarden, true);
    assert.equal(state.pantry['food-milk'], 1);
    assert.equal(state.cats.yuzu, undefined);
  });

  it('uses long-term unlock costs and deducts fish cleanly', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    state = { ...state, fish: 150 };
    assert.equal(CAT_MAP.yuzu.unlockCost, 120);
    const failExpensive = unlockCat(state, 'pudding');
    assert.equal(failExpensive.ok, false);

    const okYuzu = unlockCat(state, 'yuzu', '2026-12-30T10:05:00.000Z');
    assert.equal(okYuzu.ok, true);
    state = okYuzu.state;
    assert.equal(state.fish, 30);
    assert.equal(state.activeCatId, 'yuzu');
    assert.equal(unlockCat(state, 'yuzu').ok, false);
  });

  it('requires owning accessories, supports collars, and allows custom cat renaming', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    state = { ...state, fish: 200 };
    assert.equal(customizeCat(state, 'mochi', { accessoryId: 'acc-crown' }).ok, false);

    state = purchaseShopItem(state, 'acc-bowtie').state;
    assert.equal(state.fish, 200 - SHOP_MAP['acc-bowtie'].price);

    const equipped = customizeCat(state, 'mochi', {
      accessoryId: 'acc-bowtie',
      collarColorId: 'sage',
      nickname: 'Luna Bean',
    });
    assert.equal(equipped.ok, true);
    assert.equal(equipped.state.cats.mochi?.accessoryId, 'acc-bowtie');
    assert.equal(equipped.state.cats.mochi?.collarColorId, 'sage');
    assert.equal(equipped.state.cats.mochi?.nickname, 'Luna Bean');

    // Blank nickname safely falls back to breed name
    const resetName = customizeCat(equipped.state, 'mochi', { nickname: '   ' });
    assert.equal(resetName.state.cats.mochi?.nickname, 'Mochi');
  });

  it('supports repeatable fish-to-food conversion and cat vitality decay/revival', () => {
    let state = createInitialState('2026-12-25T10:00:00.000Z');
    state = { ...state, fish: 200 };

    const buyMilk = purchaseShopItem(state, 'food-milk');
    assert.equal(buyMilk.ok, true);
    state = buyMilk.state;
    assert.equal(state.pantry['food-milk'], 2);

    const buyMeat = purchaseShopItem(state, 'food-meat');
    assert.equal(buyMeat.ok, true);
    state = buyMeat.state;
    assert.equal(state.pantry['food-meat'], 1);

    // 3 days unfed -> tired
    const tired = computeCatVitality(state.cats.mochi!, '2026-12-28T11:00:00.000Z');
    assert.equal(tired.wellness, 'tired');

    // 6 days unfed -> weak
    const weak = computeCatVitality(state.cats.mochi!, '2026-12-31T11:00:00.000Z');
    assert.equal(weak.wellness, 'weak');

    // Feed Meat Feast -> immediately restored to 100% thriving!
    const fed = feedCat(state, 'mochi', 'food-meat', '2026-12-31T11:05:00.000Z');
    assert.equal(fed.ok, true);
    assert.equal(fed.state.pantry['food-meat'], 0);
    const revived = computeCatVitality(fed.state.cats.mochi!, '2026-12-31T11:06:00.000Z');
    assert.equal(revived.wellness, 'thriving');
    assert.equal(revived.energy, 100);

    // Guard: feeding when already at 100% energy refuses & never wastes food!
    const wasted = feedCat(fed.state, 'mochi', 'food-milk', '2026-12-31T11:07:00.000Z');
    assert.equal(wasted.ok, false);
    assert.equal(wasted.state.pantry['food-milk'], fed.state.pantry['food-milk']);
  });

  it('auto-places purchased toys/decor and refuses food/accessories placement', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    state = { ...state, fish: 300 };
    state = purchaseShopItem(state, 'toy-yarn').state;
    assert.equal(state.placedGardenItems.includes('toy-yarn'), true);

    state = toggleGardenItemPlaced(state, 'toy-yarn').state;
    assert.equal(state.placedGardenItems.includes('toy-yarn'), false);

    assert.equal(toggleGardenItemPlaced(state, 'food-milk').ok, false);
    assert.equal(
      toggleGardenItemPlaced(purchaseShopItem(state, 'acc-bowtie').state, 'acc-bowtie').ok,
      false,
    );
  });

  it('handles streak rollover with well-fed shield and awards today summary', () => {
    let state = createInitialState('2026-12-29T10:00:00.000Z');
    state = completeSession(state, {
      taskName: 'Study notes',
      durationSeconds: 25 * 60,
      mode: 'focus',
      nowIso: '2026-12-29T12:00:00.000Z',
    }).state;
    assert.equal(state.streak, 1);

    // Well-fed Mochi protects streak across 1 missed day (Dec 29 -> Dec 31)!
    const shielded = completeSession(state, {
      taskName: 'Write outline',
      durationSeconds: 25 * 60,
      mode: 'focus',
      nowIso: '2026-12-31T09:00:00.000Z',
    });
    assert.equal(shielded.state.streak, 2);

    const sent = sendCatToGarden(shielded.state, 'mochi', '2026-12-31T09:01:00.000Z');
    assert.equal(sent.state.lastCelebration?.sentToGarden, true);

    const petted = petGardenCat(sent.state, 'mochi', '2026-12-31T09:02:00.000Z');
    assert.equal(petted.state.cats.mochi!.affection, sent.state.cats.mochi!.affection + 1);

    const summary = getTodaySummary(shielded.state, '2026-12-31T18:00:00.000Z');
    assert.equal(summary.sessionsToday, 1);
    assert.equal(summary.minutesToday, 25);
    assert.equal(selectActiveCat(shielded.state, 'taro').ok, false);

    // Completing after 30s does NOT add a session, fish, or streak bump
    const subMin = completeSession(shielded.state, {
      taskName: 'Too short sprint',
      durationSeconds: 30,
      mode: 'focus',
      nowIso: '2026-12-31T19:00:00.000Z',
    });
    assert.equal(subMin.celebration.reward.totalFish, 0);
    assert.equal(subMin.state.fish, shielded.state.fish);
    assert.equal(subMin.state.totalSessions, shielded.state.totalSessions);
    assert.equal(subMin.state.sessions.length, shielded.state.sessions.length);
  });
});

describe('storage serialization', () => {
  it('round-trips pantry, themes, sound, and recovers safely from corrupt/v1 JSON', () => {
    let state = createInitialState('2026-12-30T10:00:00.000Z');
    state = { ...state, fish: 300, themeId: 'matcha', appearance: 'night', soundEnabled: false };
    state = unlockCat(state, 'yuzu', '2026-12-30T10:01:00.000Z').state;
    state = purchaseShopItem(state, 'food-meat').state;

    const restored = deserializeState(serializeState(state), '2026-12-30T11:00:00.000Z');
    assert.equal(restored.themeId, 'matcha');
    assert.equal(restored.appearance, 'night');
    assert.equal(restored.soundEnabled, false);
    assert.equal(restored.pantry['food-meat'], 1);
    assert.equal(restored.cats.yuzu?.id, 'yuzu');

    const corrupt = deserializeState('{broken', '2026-12-30T11:00:00.000Z');
    assert.equal(corrupt.activeCatId, 'mochi');
    assert.equal(corrupt.fish, STARTER_FISH);
    assert.equal(corrupt.pantry['food-milk'], 1);
    assert.equal(corrupt.keepScreenAwake, true);

    const noAwake = deserializeState(
      serializeState({ ...state, keepScreenAwake: false, userName: 'Abdul', onboardingCompleted: true }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(noAwake.keepScreenAwake, false);
    assert.equal(noAwake.userName, 'Abdul');
    assert.equal(noAwake.onboardingCompleted, true);
    assert.equal(corrupt.userName, '');
    assert.equal(corrupt.onboardingCompleted, false);
    assert.equal(corrupt.avatarId, 'initials');
    assert.equal(corrupt.lifeModules.enabled, true);
    assert.equal(corrupt.lifeModules.finance, true);
    assert.equal(corrupt.lifeModules.deen, true);

    const customModules = deserializeState(
      serializeState({
        ...state,
        themeId: 'glass',
        lifeModules: {
          enabled: false,
          notes: true,
          todos: true,
          reminders: false,
          habits: true,
          deen: false,
          finance: false,
        },
      }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(customModules.themeId, 'glass');
    assert.equal(customModules.lifeModules.enabled, false);
    assert.equal(customModules.lifeModules.deen, false);
    assert.equal(customModules.lifeModules.finance, false);
    assert.equal(customModules.lifeModules.notes, true);

    const withAvatar = deserializeState(
      serializeState({ ...state, avatarId: 'yuzu' }),
      '2026-12-30T11:00:00.000Z',
    );
    assert.equal(withAvatar.avatarId, 'yuzu');

    // Session deletion & clear all preserve wallet fish while adjusting totals cleanly
    let logged = completeSession(state, {
      taskName: 'Mistaken test sprint',
      durationSeconds: 10 * 60,
      mode: 'focus',
      nowIso: '2026-12-30T12:00:00.000Z',
    }).state;
    const fishAfter = logged.fish;
    const removedId = logged.sessions[0].id;
    logged = deleteSession(logged, removedId);
    assert.equal(logged.sessions.length, 0);
    assert.equal(logged.totalSessions, 0);
    assert.equal(logged.totalFocusSeconds, 0);
    assert.equal(logged.fish, fishAfter);

    const cleared = clearAllSessions(
      completeSession(logged, {
        taskName: 'Another sprint',
        durationSeconds: 5 * 60,
        mode: 'focus',
        nowIso: '2026-12-30T12:10:00.000Z',
      }).state,
    );
    assert.equal(cleared.sessions.length, 0);
    assert.equal(cleared.totalSessions, 0);
  });
});
