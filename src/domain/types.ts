export type ThemeId = 'warm-oat' | 'matcha' | 'sakura' | 'blueberry' | 'glass';

export type AppearanceMode = 'day' | 'night';

export type AvatarId =
  | 'initials'
  | 'mochi'
  | 'yuzu'
  | 'miso'
  | 'taro'
  | 'matcha'
  | 'pudding'
  | 'emblem-moon'
  | 'emblem-leaf'
  | 'emblem-sun'
  | 'emblem-heart';

export type CatId = 'mochi' | 'yuzu' | 'miso' | 'taro' | 'matcha' | 'pudding';

export type AccessoryId =
  | 'acc-bowtie'
  | 'acc-scarf'
  | 'acc-glasses'
  | 'acc-bandana'
  | 'acc-crown'
  | 'acc-leaf'
  | 'acc-beret'
  | 'acc-beanie'
  | 'acc-headphones'
  | 'acc-sunglasses'
  | 'acc-chef'
  | 'acc-wizard';

export type ToyId =
  | 'toy-yarn'
  | 'toy-feather'
  | 'toy-mouse'
  | 'toy-bellball'
  | 'toy-box'
  | 'toy-tunnel'
  | 'toy-scratcher'
  | 'toy-butterflies';

export type DecorId =
  | 'dec-cushion'
  | 'dec-bowl'
  | 'dec-lantern'
  | 'dec-flowers'
  | 'dec-picnic'
  | 'dec-cattree'
  | 'dec-bench'
  | 'dec-bonsai'
  | 'dec-gazebo'
  | 'dec-fountain';

export type FoodId = 'food-milk' | 'food-salmon' | 'food-meat';

export type ShopItemId = AccessoryId | ToyId | DecorId | FoodId;

export type ShopCategory = 'accessory' | 'toy' | 'decor' | 'food';

export type TimerMode = 'focus' | 'break';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export type CatMood = 'curious' | 'walking' | 'resting' | 'happy' | 'sleepy' | 'focused' | 'tired' | 'weak';

export type CatWellness = 'thriving' | 'hungry' | 'tired' | 'weak';

export interface CatBreed {
  id: CatId;
  name: string;
  breedLabel: string;
  personality: string;
  favoriteThing: string;
  unlockCost: number;
  baseColor: string;
  shadeColor: string;
  patchColor: string;
  bellyColor: string;
  earInnerColor: string;
  noseColor: string;
  eyeColor: string;
  stripeColor?: string;
  accentBg: string;
  accentInk: string;
  starter?: boolean;
}

export interface CollarColor {
  id: string;
  label: string;
  hex: string;
  bellHex: string;
}

export interface ShopItem {
  id: ShopItemId;
  name: string;
  description: string;
  category: ShopCategory;
  price: number;
  accentBg: string;
  accentInk: string;
  slot?: 'head' | 'neck' | 'face';
  consumable?: boolean;
  energyRestore?: number;
  affectionBoost?: number;
  gardenSpot?: {
    xPct: number; // 0..100 inside garden canvas
    yPct: number; // 0..100 inside garden canvas
    scale: number;
    layer: 'back' | 'mid' | 'front';
  };
}

export interface TimerPreset {
  id: string;
  label: string;
  minutes: number;
  mode: TimerMode;
  fishHint: number;
}

export interface OwnedCatState {
  id: CatId;
  unlockedAt: string;
  accessoryId: AccessoryId | null;
  collarColorId: string;
  nickname: string;
  sessionsCompleted: number;
  affection: number;
  inGarden: boolean;
  lastGardenVisitAt: string | null;
  lastPettedAt: string | null;
  lastFedAt: string;
  energy: number; // 0..100
}

export interface FocusSessionRecord {
  id: string;
  taskName: string;
  durationSeconds: number;
  mode: TimerMode;
  catId: CatId;
  fishEarned: number;
  bonusFish: number;
  completedAt: string;
  dayKey: string;
}

export interface RewardSummary {
  baseFish: number;
  streakBonus: number;
  firstTodayBonus: number;
  totalFish: number;
  newStreak: number;
  minutesAdded: number;
}

export interface ActiveTimerState {
  presetId: string;
  mode: TimerMode;
  taskName: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: TimerStatus;
  endTimeMs: number | null;
  startedAtMs: number | null;
}

export interface PendingCelebration {
  session: FocusSessionRecord;
  reward: RewardSummary;
  sentToGarden: boolean;
}

export interface LifeModulesConfig {
  enabled: boolean;
  notes: boolean;
  todos: boolean;
  reminders: boolean;
  habits: boolean;
  deen: boolean;
  finance: boolean;
}

export interface FocusCatState {
  version: number;
  fish: number;
  totalFishEarned: number;
  streak: number;
  bestStreak: number;
  lastFocusDayKey: string | null;
  totalFocusSeconds: number;
  totalSessions: number;
  activeCatId: CatId;
  cats: Record<CatId, OwnedCatState | undefined>;
  ownedItems: ShopItemId[];
  placedGardenItems: ShopItemId[];
  pantry: Record<FoodId, number>;
  sessions: FocusSessionRecord[];
  activeTimer: ActiveTimerState;
  lastCelebration: PendingCelebration | null;
  themeId: ThemeId;
  appearance: AppearanceMode;
  soundEnabled: boolean;
  keepScreenAwake: boolean;
  userName: string;
  avatarId: AvatarId;
  onboardingCompleted: boolean;
  lifeModules: LifeModulesConfig;
}

export interface ActionResult<T = FocusCatState> {
  ok: boolean;
  state: T;
  error?: string;
}

export interface TodaySummary {
  sessionsToday: number;
  minutesToday: number;
  fishToday: number;
}
