import { CAT_MAP, SHOP_MAP, STATE_VERSION } from './catalog';
import { createInitialState, createOwnedCat, DEFAULT_LIFE_MODULES } from './economy';
import type { AppearanceMode, AvatarId, CatId, FocusCatState, FoodId, LifeModulesConfig, OwnedCatState, ShopItemId, ThemeId } from './types';

const VALID_THEMES: readonly ThemeId[] = ['warm-oat', 'matcha', 'sakura', 'blueberry', 'glass'];
const VALID_APPEARANCES: readonly AppearanceMode[] = ['day', 'night'];
const VALID_AVATARS: readonly AvatarId[] = [
  'initials',
  'mochi',
  'yuzu',
  'miso',
  'taro',
  'matcha',
  'pudding',
  'emblem-moon',
  'emblem-leaf',
  'emblem-sun',
  'emblem-heart',
];

export const STORAGE_KEY = '@focuscat/state/v1';

export function serializeState(state: FocusCatState): string {
  return JSON.stringify(state);
}

export function deserializeState(
  raw: string | null | undefined,
  fallbackNowIso = new Date().toISOString(),
): FocusCatState {
  const fallback = createInitialState(fallbackNowIso);
  if (!raw || typeof raw !== 'string') {
    return fallback;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FocusCatState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return fallback;
    }

    const cats: Record<CatId, OwnedCatState | undefined> = { ...fallback.cats };
    if (parsed.cats && typeof parsed.cats === 'object') {
      for (const key of Object.keys(CAT_MAP) as CatId[]) {
        const entry = parsed.cats[key];
        if (entry && typeof entry === 'object' && entry.id === key) {
          cats[key] = {
            ...createOwnedCat(key, fallbackNowIso, key === 'mochi'),
            ...entry,
          };
        }
      }
    }

    // Ensure starter cat always exists
    if (!cats.mochi) {
      cats.mochi = createOwnedCat('mochi', fallbackNowIso, true);
    }

    const ownedItems: ShopItemId[] = Array.isArray(parsed.ownedItems)
      ? Array.from(
          new Set(
            parsed.ownedItems.filter(
              (id): id is ShopItemId => typeof id === 'string' && id in SHOP_MAP,
            ),
          ),
        )
      : [];

    const placedGardenItems: ShopItemId[] = Array.isArray(parsed.placedGardenItems)
      ? Array.from(
          new Set(
            parsed.placedGardenItems.filter(
              (id): id is ShopItemId =>
                typeof id === 'string' &&
                ownedItems.includes(id as ShopItemId) &&
                (SHOP_MAP[id as ShopItemId].category === 'toy' ||
                  SHOP_MAP[id as ShopItemId].category === 'decor'),
            ),
          ),
        )
      : [];

    const pantry: Record<FoodId, number> = {
      'food-milk':
        parsed.pantry && typeof parsed.pantry['food-milk'] === 'number'
          ? Math.max(0, Math.floor(parsed.pantry['food-milk']))
          : fallback.pantry['food-milk'],
      'food-salmon':
        parsed.pantry && typeof parsed.pantry['food-salmon'] === 'number'
          ? Math.max(0, Math.floor(parsed.pantry['food-salmon']))
          : 0,
      'food-meat':
        parsed.pantry && typeof parsed.pantry['food-meat'] === 'number'
          ? Math.max(0, Math.floor(parsed.pantry['food-meat']))
          : 0,
    };

    const activeCatId: CatId =
      parsed.activeCatId && cats[parsed.activeCatId] ? parsed.activeCatId : 'mochi';

    return {
      version: STATE_VERSION,
      fish: typeof parsed.fish === 'number' && Number.isFinite(parsed.fish) ? Math.max(0, Math.floor(parsed.fish)) : fallback.fish,
      totalFishEarned:
        typeof parsed.totalFishEarned === 'number' && Number.isFinite(parsed.totalFishEarned)
          ? Math.max(0, Math.floor(parsed.totalFishEarned))
          : fallback.totalFishEarned,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? Math.max(0, Math.floor(parsed.streak)) : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
          ? Math.max(0, Math.floor(parsed.bestStreak))
          : 0,
      lastFocusDayKey: typeof parsed.lastFocusDayKey === 'string' ? parsed.lastFocusDayKey : null,
      totalFocusSeconds:
        typeof parsed.totalFocusSeconds === 'number' && Number.isFinite(parsed.totalFocusSeconds)
          ? Math.max(0, Math.floor(parsed.totalFocusSeconds))
          : 0,
      totalSessions:
        typeof parsed.totalSessions === 'number' && Number.isFinite(parsed.totalSessions)
          ? Math.max(0, Math.floor(parsed.totalSessions))
          : 0,
      activeCatId,
      cats,
      ownedItems,
      placedGardenItems,
      pantry,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, 100) : [],
      activeTimer:
        parsed.activeTimer && typeof parsed.activeTimer === 'object'
          ? {
              ...fallback.activeTimer,
              ...parsed.activeTimer,
              remainingSeconds: Math.max(0, Number(parsed.activeTimer.remainingSeconds ?? fallback.activeTimer.remainingSeconds)),
              totalSeconds: Math.max(1, Number(parsed.activeTimer.totalSeconds ?? fallback.activeTimer.totalSeconds)),
            }
          : fallback.activeTimer,
      lastCelebration: parsed.lastCelebration ?? null,
      themeId:
        parsed.themeId && VALID_THEMES.includes(parsed.themeId)
          ? parsed.themeId
          : 'warm-oat',
      appearance:
        parsed.appearance && VALID_APPEARANCES.includes(parsed.appearance)
          ? parsed.appearance
          : 'day',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      keepScreenAwake: typeof parsed.keepScreenAwake === 'boolean' ? parsed.keepScreenAwake : true,
      userName: typeof parsed.userName === 'string' ? parsed.userName.trim().slice(0, 24) : '',
      avatarId:
        parsed.avatarId && VALID_AVATARS.includes(parsed.avatarId)
          ? parsed.avatarId
          : 'initials',
      onboardingCompleted:
        typeof parsed.onboardingCompleted === 'boolean'
          ? parsed.onboardingCompleted
          : Boolean(typeof parsed.userName === 'string' && parsed.userName.trim().length > 0),
      lifeModules:
        parsed.lifeModules && typeof parsed.lifeModules === 'object'
          ? {
              enabled:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).enabled === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).enabled)
                  : DEFAULT_LIFE_MODULES.enabled,
              notes:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).notes === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).notes)
                  : DEFAULT_LIFE_MODULES.notes,
              todos:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).todos === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).todos)
                  : DEFAULT_LIFE_MODULES.todos,
              reminders:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).reminders === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).reminders)
                  : DEFAULT_LIFE_MODULES.reminders,
              habits:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).habits === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).habits)
                  : DEFAULT_LIFE_MODULES.habits,
              deen:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).deen === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).deen)
                  : DEFAULT_LIFE_MODULES.deen,
              finance:
                typeof (parsed.lifeModules as Partial<LifeModulesConfig>).finance === 'boolean'
                  ? Boolean((parsed.lifeModules as Partial<LifeModulesConfig>).finance)
                  : DEFAULT_LIFE_MODULES.finance,
            }
          : { ...DEFAULT_LIFE_MODULES },
    };
  } catch {
    return fallback;
  }
}
