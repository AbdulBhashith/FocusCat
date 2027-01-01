import { CAT_MAP, COLLAR_MAP, DEFAULT_PRESET, SHOP_MAP, STARTER_FISH, STATE_VERSION } from './catalog';
import { calculateSessionReward } from './timer';
import type {
  AccessoryId,
  ActionResult,
  CatId,
  CatWellness,
  FocusCatState,
  FocusSessionRecord,
  FoodId,
  LifeModulesConfig,
  OwnedCatState,
  PendingCelebration,
  ShopItemId,
  TimerMode,
  TodaySummary,
} from './types';

export const DEFAULT_LIFE_MODULES: LifeModulesConfig = {
  enabled: true,
  notes: true,
  todos: true,
  reminders: true,
  habits: true,
  deen: true,
  finance: true,
};

export const EMPTY_PANTRY: Record<FoodId, number> = {
  'food-milk': 0,
  'food-salmon': 0,
  'food-meat': 0,
};

export interface CatVitality {
  energy: number; // 0..100
  wellness: CatWellness;
  daysSinceFed: number;
  statusLabel: string;
}

/**
 * Computes real-time cat vitality from lastFedAt (offline safe, no background timers needed).
 * Gentle Finch-inspired curve:
 * - 0..1 days unfed -> thriving
 * - 2 days unfed    -> hungry (-25/day after day 1)
 * - 3..4 days unfed -> tired
 * - 5+ days unfed   -> weak (revives immediately when fed milk, salmon, or meat!)
 */
export function computeCatVitality(
  cat: Pick<OwnedCatState, 'lastFedAt' | 'energy'>,
  nowIso = new Date().toISOString(),
): CatVitality {
  const nowMs = new Date(nowIso).getTime();
  const fedMs = new Date(cat.lastFedAt).getTime();
  const safeDays =
    Number.isFinite(nowMs) && Number.isFinite(fedMs) && nowMs >= fedMs
      ? Math.floor((nowMs - fedMs) / (24 * 60 * 60 * 1000))
      : 0;

  const decay = safeDays <= 1 ? 0 : (safeDays - 1) * 26;
  const energy = Math.max(0, Math.min(100, Math.round((cat.energy ?? 100) - decay)));

  if (safeDays >= 5 || energy <= 10) {
    return {
      energy,
      wellness: 'weak',
      daysSinceFed: safeDays,
      statusLabel: 'Weak — needs milk or meat',
    };
  }
  if (safeDays >= 3 || energy <= 38) {
    return {
      energy,
      wellness: 'tired',
      daysSinceFed: safeDays,
      statusLabel: 'Tired — feed to perk up',
    };
  }
  if (safeDays >= 2 || energy <= 66) {
    return {
      energy,
      wellness: 'hungry',
      daysSinceFed: safeDays,
      statusLabel: 'Getting hungry',
    };
  }
  return {
    energy,
    wellness: 'thriving',
    daysSinceFed: safeDays,
    statusLabel: 'Well-fed & happy',
  };
}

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
    lastFedAt: nowIso,
    energy: 100,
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
    pantry: { 'food-milk': 1, 'food-salmon': 0, 'food-meat': 0 },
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
    keepScreenAwake: true,
    userName: '',
    avatarId: 'initials',
    onboardingCompleted: false,
    lifeModules: { ...DEFAULT_LIFE_MODULES },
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
      ? patch.nickname.trim().slice(0, 16) || CAT_MAP[catId].name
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
  if (state.fish < item.price) {
    return {
      ok: false,
      state,
      error: `Need ${item.price - state.fish} more fish.`,
    };
  }

  // Repeatable consumable food items convert fish -> pantry snacks
  if (item.category === 'food') {
    const foodId = itemId as FoodId;
    return {
      ok: true,
      state: {
        ...state,
        fish: state.fish - item.price,
        pantry: {
          ...state.pantry,
          [foodId]: (state.pantry[foodId] ?? 0) + 1,
        },
      },
    };
  }

  if (state.ownedItems.includes(itemId)) {
    return { ok: false, state, error: 'You already own this item.' };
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

export function feedCat(
  state: FocusCatState,
  catId: CatId,
  foodId: FoodId,
  nowIso = new Date().toISOString(),
): ActionResult {
  const owned = state.cats[catId];
  if (!owned) {
    return { ok: false, state, error: 'Cat is not unlocked yet.' };
  }
  const item = SHOP_MAP[foodId];
  if (!item || item.category !== 'food') {
    return { ok: false, state, error: 'That is not cat food.' };
  }
  const qty = state.pantry[foodId] ?? 0;
  if (qty <= 0) {
    return { ok: false, state, error: `Buy ${item.name} in the Fish Shop first.` };
  }

  const currentVitality = computeCatVitality(owned, nowIso);
  if (currentVitality.energy >= 100) {
    return {
      ok: false,
      state,
      error: `${owned.nickname || CAT_MAP[catId].name} is already full (100% energy)!`,
    };
  }
  const nextEnergy = Math.min(100, currentVitality.energy + (item.energyRestore ?? 40));

  return {
    ok: true,
    state: {
      ...state,
      pantry: {
        ...state.pantry,
        [foodId]: qty - 1,
      },
      cats: {
        ...state.cats,
        [catId]: {
          ...owned,
          energy: nextEnergy,
          lastFedAt: nowIso,
          affection: owned.affection + (item.affectionBoost ?? 2),
        },
      },
    },
  };
}

export function toggleGardenItemPlaced(state: FocusCatState, itemId: ShopItemId): ActionResult {
  const item = SHOP_MAP[itemId];
  if (!item || (item.category !== 'toy' && item.category !== 'decor')) {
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

  const completedMinutes = Math.floor(Math.max(0, params.durationSeconds) / 60);
  const qualifiesForFocus = params.mode === 'focus' && completedMinutes >= 1;

  let nextStreak = state.streak;
  let nextLastFocusDayKey = state.lastFocusDayKey;
  let isFirstFocusToday = false;

  if (qualifiesForFocus) {
    const vitality = computeCatVitality(activeOwned, nowIso);
    const hasFedShield = vitality.wellness === 'thriving';
    const twoDaysAgoKey = getPreviousDayKey(getPreviousDayKey(dayKey));

    if (state.lastFocusDayKey === dayKey) {
      nextStreak = Math.max(1, state.streak);
    } else if (state.lastFocusDayKey === getPreviousDayKey(dayKey)) {
      nextStreak = state.streak + 1;
      isFirstFocusToday = true;
    } else if (hasFedShield && state.lastFocusDayKey === twoDaysAgoKey && state.streak > 0) {
      // A well-fed cat protects your streak for 1 missed day!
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
  const shouldLogSession = completedMinutes >= 1;

  const session: FocusSessionRecord = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskName: cleanTask,
    durationSeconds: Math.max(0, Math.floor(params.durationSeconds)),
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

  const updatedCat: OwnedCatState = shouldLogSession
    ? {
        ...activeOwned,
        sessionsCompleted: activeOwned.sessionsCompleted + (qualifiesForFocus ? 1 : 0),
        affection: activeOwned.affection + (qualifiesForFocus ? 2 : 1),
      }
    : activeOwned;

  const nextState: FocusCatState = {
    ...state,
    fish: state.fish + reward.totalFish,
    totalFishEarned: state.totalFishEarned + reward.totalFish,
    streak: nextStreak,
    bestStreak: Math.max(state.bestStreak, nextStreak),
    lastFocusDayKey: nextLastFocusDayKey,
    totalFocusSeconds:
      state.totalFocusSeconds + (qualifiesForFocus ? completedMinutes * 60 : 0),
    totalSessions: state.totalSessions + (qualifiesForFocus ? 1 : 0),
    cats: {
      ...state.cats,
      [activeOwned.id]: updatedCat,
    },
    sessions: shouldLogSession ? [session, ...state.sessions].slice(0, 100) : state.sessions,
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

/**
 * Deletes a single session log entry and updates totalSessions / totalFocusSeconds cleanly.
 * Wallet fish are preserved so deleting an old log never drops spent balances unexpectedly.
 */
export function deleteSession(
  state: FocusCatState,
  sessionId: string,
): FocusCatState {
  const target = state.sessions.find((s) => s.id === sessionId);
  if (!target) return state;

  const isFocus = target.mode === 'focus';
  const nextSessions = state.sessions.filter((s) => s.id !== sessionId);

  return {
    ...state,
    sessions: nextSessions,
    totalSessions: isFocus ? Math.max(0, state.totalSessions - 1) : state.totalSessions,
    totalFocusSeconds: isFocus
      ? Math.max(0, state.totalFocusSeconds - Math.max(0, target.durationSeconds))
      : state.totalFocusSeconds,
  };
}

export function clearAllSessions(state: FocusCatState): FocusCatState {
  if (state.sessions.length === 0) return state;
  return {
    ...state,
    sessions: [],
    totalSessions: 0,
    totalFocusSeconds: 0,
  };
}
