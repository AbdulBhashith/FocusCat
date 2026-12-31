import { CAT_MAP, COLLAR_MAP, DEFAULT_PRESET, SHOP_MAP, STARTER_FISH, STATE_VERSION } from './catalog';
import { calculateSessionReward } from './timer';
import type {
  AccessoryId,
  ActionResult,
  CatId,
  FocusCatState,
  FocusSessionRecord,
  OwnedCatState,
  PendingCelebration,
  ShopItemId,
  TimerMode,
  TodaySummary,
} from './types';

export function getLocalDayKey(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getPreviousDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return getLocalDayKey(date);
}

export function createOwnedCat(id: CatId, nowIso: string, inGarden = false): OwnedCatState {
  const breed = CAT_MAP[id];
  return {
    id,
    unlockedAt: nowIso,
    accessoryId: null,
    collarColorId: id === 'mochi' ? 'peach' : id === 'yuzu' ? 'honey' : id === 'taro' ? 'lavender' : id === 'matcha' ? 'sage' : id === 'miso' ? 'sky' : 'blush',
    nickname: breed.name,
    sessionsCompleted: 0,
    affection: 1,
    inGarden,
    lastGardenVisitAt: inGarden ? nowIso : null,
    lastPettedAt: null,
  };
}

export function createInitialState(nowIso = new Date().toISOString()): FocusCatState {
  return {
    version: STATE_VERSION,
    fish: STARTER_FISH,
    totalFishEarned: STARTER_FISH,
    streak: 0,
    bestStreak: 0,
    lastFocusDayKey: null,
    totalFocusSeconds: 0,
    totalSessions: 0,
    activeCatId: 'mochi',
    cats: {
      mochi: createOwnedCat('mochi', nowIso, true),
      yuzu: undefined,
      miso: undefined,
      taro: undefined,
      matcha: undefined,
      pudding: undefined,
    },
    ownedItems: [],
    placedGardenItems: [],
    sessions: [],
    activeTimer: {
      presetId: DEFAULT_PRESET.id,
      mode: DEFAULT_PRESET.mode,
      taskName: 'Deep focus sprint',
      totalSeconds: DEFAULT_PRESET.minutes * 60,
      remainingSeconds: DEFAULT_PRESET.minutes * 60,
      status: 'idle',
      endTimeMs: null,
      startedAtMs: null,
    },
    lastCelebration: null,
    themeId: 'warm-oat',
    appearance: 'day',
    soundEnabled: true,
  };
}

export function unlockCat(
  state: FocusCatState,
  catId: CatId,
  nowIso = new Date().toISOString(),
): ActionResult {
  const breed = CAT_MAP[catId];
  if (!breed) {
    return { ok: false, state, error: 'Cat not found.' };
  }
  if (state.cats[catId]) {
    return { ok: false, state, error: `${breed.name} is already in your family!` };
  }
  if (state.fish < breed.unlockCost) {
    return {
      ok: false,
      state,
      error: `Need ${breed.unlockCost - state.fish} more fish to adopt ${breed.name}.`,
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      fish: state.fish - breed.unlockCost,
      cats: {
        ...state.cats,
        [catId]: createOwnedCat(catId, nowIso, true),
      },
      activeCatId: catId,
    },
  };
}

export function selectActiveCat(state: FocusCatState, catId: CatId): ActionResult {
  if (!state.cats[catId]) {
    return { ok: false, state, error: 'Adopt this cat first.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      activeCatId: catId,
    },
  };
}

export function customizeCat(
  state: FocusCatState,
  catId: CatId,
  patch: { accessoryId?: AccessoryId | null; collarColorId?: string; nickname?: string },
): ActionResult {
  const owned = state.cats[catId];
  if (!owned) {
    return { ok: false, state, error: 'Cat is not unlocked yet.' };
  }

  if (patch.accessoryId !== undefined && patch.accessoryId !== null) {
    if (!state.ownedItems.includes(patch.accessoryId)) {
      return { ok: false, state, error: 'Buy this accessory in the Fish Shop first.' };
    }
    const item = SHOP_MAP[patch.accessoryId];
    if (!item || item.category !== 'accessory') {
      return { ok: false, state, error: 'Item is not a wearable accessory.' };
    }
  }

  if (patch.collarColorId !== undefined && !COLLAR_MAP[patch.collarColorId]) {
    return { ok: false, state, error: 'Invalid collar color.' };
  }

  const nextNickname =
    patch.nickname !== undefined
      ? patch.nickname.trim().slice(0, 14) || CAT_MAP[catId].name
      : owned.nickname;

  return {
    ok: true,
    state: {
      ...state,
      cats: {
        ...state.cats,
        [catId]: {
          ...owned,
          accessoryId:
            patch.accessoryId !== undefined ? patch.accessoryId : owned.accessoryId,
          collarColorId:
            patch.collarColorId !== undefined ? patch.collarColorId : owned.collarColorId,
          nickname: nextNickname,
        },
      },
    },
  };
}

export function purchaseShopItem(state: FocusCatState, itemId: ShopItemId): ActionResult {
  const item = SHOP_MAP[itemId];
  if (!item) {
    return { ok: false, state, error: 'Item not found.' };
  }
  if (state.ownedItems.includes(itemId)) {
    return { ok: false, state, error: 'You already own this item.' };
  }
  if (state.fish < item.price) {
    return {
      ok: false,
      state,
      error: `Need ${item.price - state.fish} more fish.`,
    };
  }

  const shouldPlaceInGarden = item.category === 'decor' || item.category === 'toy';
  const nextPlaced = shouldPlaceInGarden
    ? Array.from(new Set([...state.placedGardenItems, itemId]))
    : state.placedGardenItems;

  return {
    ok: true,
    state: {
      ...state,
      fish: state.fish - item.price,
      ownedItems: [...state.ownedItems, itemId],
      placedGardenItems: nextPlaced,
    },
  };
}

export function toggleGardenItemPlaced(state: FocusCatState, itemId: ShopItemId): ActionResult {
  const item = SHOP_MAP[itemId];
  if (!item || item.category === 'accessory') {
    return { ok: false, state, error: 'Only toys and decorations can be placed in the garden.' };
  }
  if (!state.ownedItems.includes(itemId)) {
    return { ok: false, state, error: 'Buy this item first.' };
  }
  const exists = state.placedGardenItems.includes(itemId);
  return {
    ok: true,
    state: {
      ...state,
      placedGardenItems: exists
        ? state.placedGardenItems.filter((id) => id !== itemId)
        : [...state.placedGardenItems, itemId],
    },
  };
}

export function sendCatToGarden(
  state: FocusCatState,
  catId: CatId,
  nowIso = new Date().toISOString(),
): ActionResult {
  const owned = state.cats[catId];
  if (!owned) {
    return { ok: false, state, error: 'Cat is not unlocked yet.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      cats: {
        ...state.cats,
        [catId]: {
          ...owned,
          inGarden: true,
          lastGardenVisitAt: nowIso,
          affection: owned.affection + 1,
        },
      },
      lastCelebration:
        state.lastCelebration && state.lastCelebration.session.catId === catId
          ? { ...state.lastCelebration, sentToGarden: true }
          : state.lastCelebration,
    },
  };
}

export function petGardenCat(
  state: FocusCatState,
  catId: CatId,
  nowIso = new Date().toISOString(),
): ActionResult {
  const owned = state.cats[catId];
  if (!owned) {
    return { ok: false, state, error: 'Cat is not unlocked yet.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      cats: {
        ...state.cats,
        [catId]: {
          ...owned,
          affection: owned.affection + 1,
          lastPettedAt: nowIso,
        },
      },
    },
  };
}

export function completeSession(
  state: FocusCatState,
  params: {
    taskName: string;
    durationSeconds: number;
    mode: TimerMode;
    catId?: CatId;
    nowIso?: string;
  },
): { state: FocusCatState; celebration: PendingCelebration } {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const dayKey = getLocalDayKey(nowIso);
  const catId = params.catId ?? state.activeCatId;
  const activeOwned = state.cats[catId] ?? state.cats[state.activeCatId] ?? createOwnedCat('mochi', nowIso, true);

  let nextStreak = state.streak;
  let nextLastFocusDayKey = state.lastFocusDayKey;
  let isFirstFocusToday = false;

  if (params.mode === 'focus') {
    if (state.lastFocusDayKey === dayKey) {
      nextStreak = Math.max(1, state.streak);
    } else if (state.lastFocusDayKey === getPreviousDayKey(dayKey)) {
      nextStreak = state.streak + 1;
      isFirstFocusToday = true;
    } else {
      nextStreak = 1;
      isFirstFocusToday = true;
    }
    nextLastFocusDayKey = dayKey;
  }

  const reward = calculateSessionReward(
    params.durationSeconds,
    params.mode,
    nextStreak,
    isFirstFocusToday,
  );

  const bonusFish = reward.streakBonus + reward.firstTodayBonus;
  const cleanTask = params.taskName.trim() || (params.mode === 'break' ? 'Cozy stretch break' : 'Focused session');

  const session: FocusSessionRecord = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskName: cleanTask,
    durationSeconds: Math.max(1, params.durationSeconds),
    mode: params.mode,
    catId: activeOwned.id,
    fishEarned: reward.baseFish,
    bonusFish,
    completedAt: nowIso,
    dayKey,
  };

  const celebration: PendingCelebration = {
    session,
    reward,
    sentToGarden: false,
  };

  const updatedCat: OwnedCatState = {
    ...activeOwned,
    sessionsCompleted: activeOwned.sessionsCompleted + (params.mode === 'focus' ? 1 : 0),
    affection: activeOwned.affection + (params.mode === 'focus' ? 2 : 1),
  };

  const nextState: FocusCatState = {
    ...state,
    fish: state.fish + reward.totalFish,
    totalFishEarned: state.totalFishEarned + reward.totalFish,
    streak: nextStreak,
    bestStreak: Math.max(state.bestStreak, nextStreak),
    lastFocusDayKey: nextLastFocusDayKey,
    totalFocusSeconds:
      state.totalFocusSeconds + (params.mode === 'focus' ? params.durationSeconds : 0),
    totalSessions: state.totalSessions + (params.mode === 'focus' ? 1 : 0),
    cats: {
      ...state.cats,
      [activeOwned.id]: updatedCat,
    },
    sessions: [session, ...state.sessions].slice(0, 100),
    activeTimer: {
      ...state.activeTimer,
      status: 'idle',
      endTimeMs: null,
      startedAtMs: null,
      remainingSeconds: state.activeTimer.totalSeconds,
    },
    lastCelebration: celebration,
  };

  return { state: nextState, celebration };
}

export function getTodaySummary(
  state: FocusCatState,
  nowIso = new Date().toISOString(),
): TodaySummary {
  const todayKey = getLocalDayKey(nowIso);
  let sessionsToday = 0;
  let secondsToday = 0;
  let fishToday = 0;

  for (const s of state.sessions) {
    if (s.dayKey !== todayKey) continue;
    if (s.mode === 'focus') {
      sessionsToday += 1;
      secondsToday += s.durationSeconds;
    }
    fishToday += s.fishEarned + s.bonusFish;
  }

  return {
    sessionsToday,
    minutesToday: Math.round(secondsToday / 60),
    fishToday,
  };
}

export function getUnlockedCats(state: FocusCatState): OwnedCatState[] {
  return (Object.values(state.cats).filter(Boolean) as OwnedCatState[]).sort((a, b) =>
    a.unlockedAt.localeCompare(b.unlockedAt),
  );
}

export function getGardenCats(state: FocusCatState): OwnedCatState[] {
  return getUnlockedCats(state).filter((c) => c.inGarden);
}
