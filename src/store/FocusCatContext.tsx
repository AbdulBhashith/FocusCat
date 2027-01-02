import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { BREAK_PRESETS, DEFAULT_PRESET, TIMER_PRESETS } from '@/domain/catalog';
import {
  clearAllSessions as clearAllSessionsDomain,
  completeSession,
  computeCatVitality,
  createInitialState,
  customizeCat as customizeCatDomain,
  deleteSession as deleteSessionDomain,
  feedCat as feedCatDomain,
  getGardenCats,
  getTodaySummary,
  getUnlockedCats,
  petGardenCat as petGardenCatDomain,
  purchaseShopItem as purchaseShopItemDomain,
  selectActiveCat as selectActiveCatDomain,
  sendCatToGarden as sendCatToGardenDomain,
  toggleGardenItemPlaced as toggleGardenItemPlacedDomain,
  unlockCat as unlockCatDomain,
  type CatVitality,
} from '@/domain/economy';
import { deserializeState, serializeState, STORAGE_KEY } from '@/domain/storage';
import { computeElapsedSeconds, computeRemainingSeconds } from '@/domain/timer';
import { haptics } from '@/utils/haptics';
import { playCompletionChime } from '@/utils/sound';
import { resolvePalette, type ThemePalette } from '@/theme/themes';
import type {
  AccessoryId,
  ActionResult,
  AppearanceMode,
  AvatarId,
  CatId,
  FocusCatState,
  FoodId,
  LifeModulesConfig,
  OwnedCatState,
  PendingCelebration,
  ShopItemId,
  ThemeId,
  TimerMode,
  TodaySummary,
} from '@/domain/types';

interface FocusCatContextValue {
  hydrated: boolean;
  state: FocusCatState;
  activeCat: OwnedCatState;
  unlockedCats: OwnedCatState[];
  gardenCats: OwnedCatState[];
  todaySummary: TodaySummary;
  remainingSeconds: number;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  selectPreset: (presetId: string) => void;
  setTimerMode: (mode: TimerMode) => void;
  setCustomMinutes: (minutes: number, mode?: TimerMode) => void;
  setTaskName: (taskName: string) => void;
  finishTimerNow: () => PendingCelebration;
  unlockCat: (catId: CatId) => ActionResult;
  selectActiveCat: (catId: CatId) => ActionResult;
  customizeCat: (
    catId: CatId,
    patch: { accessoryId?: AccessoryId | null; collarColorId?: string; nickname?: string },
  ) => ActionResult;
  purchaseItem: (itemId: ShopItemId) => ActionResult;
  toggleGardenItem: (itemId: ShopItemId) => ActionResult;
  sendCatToGarden: (catId: CatId) => ActionResult;
  petCat: (catId: CatId) => ActionResult;
  feedCat: (catId: CatId, foodId: FoodId) => ActionResult;
  getCatVitality: (cat: OwnedCatState) => CatVitality;
  clearCelebration: () => void;
  palette: ThemePalette;
  isNight: boolean;
  setTheme: (themeId: ThemeId) => void;
  setAppearance: (appearance: AppearanceMode) => void;
  toggleAppearance: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  setKeepScreenAwake: (enabled: boolean) => void;
  toggleKeepScreenAwake: () => void;
  setUserName: (name: string) => void;
  setAvatarId: (avatarId: AvatarId) => void;
  completeOnboarding: (name?: string, avatarId?: AvatarId) => void;
  deleteSession: (sessionId: string) => void;
  clearSessions: () => void;
  awardBonusFish: (amount: number) => void;
  toggleLifeModule: (key: keyof LifeModulesConfig) => void;
  importFocusState: (nextState: FocusCatState) => void;
}

const FocusCatContext = createContext<FocusCatContextValue | null>(null);

export function FocusCatProvider({
  children,
  onSessionComplete,
}: {
  children: React.ReactNode;
  onSessionComplete?: (celebration: PendingCelebration) => void;
}) {
  const [state, setState] = useState<FocusCatState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const completingRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const onSessionCompleteRef = useRef(onSessionComplete);
  onSessionCompleteRef.current = onSessionComplete;

  // Hydrate from AsyncStorage
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const restored = deserializeState(raw);
        setState(restored);
      })
      .catch(() => {
        // Keep clean initial state on storage error
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist whenever state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    const handle = setTimeout(() => {
      void AsyncStorage.setItem(STORAGE_KEY, serializeState(state)).catch(() => {});
    }, 120);
    return () => clearTimeout(handle);
  }, [state, hydrated]);

  // Complete session helper (uses ACTUAL elapsed seconds so early finishes reward fairly)
  const triggerCompletion = useCallback(
    (current: FocusCatState, forcedFull = false): PendingCelebration => {
      const elapsedSeconds = forcedFull
        ? current.activeTimer.totalSeconds
        : computeElapsedSeconds(
            current.activeTimer.totalSeconds,
            current.activeTimer.endTimeMs,
            current.activeTimer.remainingSeconds,
            Date.now(),
            current.activeTimer.status,
          );
      const { state: next, celebration } = completeSession(current, {
        taskName: current.activeTimer.taskName,
        durationSeconds: elapsedSeconds,
        mode: current.activeTimer.mode,
        catId: current.activeCatId,
      });
      stateRef.current = next;
      setState(next);
      if (celebration.reward.totalFish > 0 && next.soundEnabled) {
        void playCompletionChime();
      }
      if (celebration.reward.totalFish > 0) {
        haptics.success();
      } else {
        haptics.warning();
      }
      return celebration;
    },
    [],
  );

  // Keep screen awake during active running sessions when enabled
  useEffect(() => {
    const tag = 'focuscat-timer';
    if (state.activeTimer.status === 'running' && state.keepScreenAwake) {
      void activateKeepAwakeAsync(tag).catch(() => {});
    } else {
      void deactivateKeepAwake(tag).catch(() => {});
    }
    return () => {
      void deactivateKeepAwake(tag).catch(() => {});
    };
  }, [state.activeTimer.status, state.keepScreenAwake]);

  // Countdown tick anchored to endTimeMs (only re-renders when the displayed second changes!)
  useEffect(() => {
    if (state.activeTimer.status !== 'running') return;
    completingRef.current = false;
    let lastDisplayedSecond = -1;

    const tick = () => {
      const currentNow = Date.now();
      const current = stateRef.current;
      if (current.activeTimer.status !== 'running' || completingRef.current) return;
      const rem = computeRemainingSeconds(
        current.activeTimer.endTimeMs,
        current.activeTimer.remainingSeconds,
        currentNow,
        current.activeTimer.status,
      );
      if (rem !== lastDisplayedSecond) {
        lastDisplayedSecond = rem;
        setNowMs(currentNow);
      }
      if (rem <= 0) {
        completingRef.current = true;
        const celebration = triggerCompletion(current, true);
        onSessionCompleteRef.current?.(celebration);
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    const sub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') tick();
    });

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [state.activeTimer.status, state.activeTimer.endTimeMs, triggerCompletion]);

  const remainingSeconds = computeRemainingSeconds(
    state.activeTimer.endTimeMs,
    state.activeTimer.remainingSeconds,
    nowMs,
    state.activeTimer.status,
  );

  const startTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    completingRef.current = false;
    setState((prev) => {
      const rem =
        prev.activeTimer.remainingSeconds > 0
          ? prev.activeTimer.remainingSeconds
          : prev.activeTimer.totalSeconds;
      return {
        ...prev,
        activeTimer: {
          ...prev.activeTimer,
          status: 'running',
          remainingSeconds: rem,
          endTimeMs: currentNow + rem * 1000,
          startedAtMs: prev.activeTimer.startedAtMs ?? currentNow,
        },
      };
    });
  }, []);

  const pauseTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setState((prev) => {
      const rem = computeRemainingSeconds(
        prev.activeTimer.endTimeMs,
        prev.activeTimer.remainingSeconds,
        currentNow,
        prev.activeTimer.status,
      );
      return {
        ...prev,
        activeTimer: {
          ...prev.activeTimer,
          status: 'paused',
          remainingSeconds: Math.max(1, rem),
          endTimeMs: null,
        },
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    completingRef.current = false;
    setState((prev) => ({
      ...prev,
      activeTimer: {
        ...prev.activeTimer,
        status: 'idle',
        remainingSeconds: prev.activeTimer.totalSeconds,
        endTimeMs: null,
        startedAtMs: null,
      },
    }));
  }, []);

  const selectPreset = useCallback((presetId: string) => {
    const allPresets = [...TIMER_PRESETS, ...BREAK_PRESETS];
    const preset = allPresets.find((p) => p.id === presetId) ?? DEFAULT_PRESET;
    completingRef.current = false;
    setState((prev) => ({
      ...prev,
      activeTimer: {
        ...prev.activeTimer,
        presetId: preset.id,
        mode: preset.mode,
        totalSeconds: preset.minutes * 60,
        remainingSeconds: preset.minutes * 60,
        status: 'idle',
        endTimeMs: null,
        startedAtMs: null,
      },
    }));
  }, []);

  const setTimerMode = useCallback((mode: TimerMode) => {
    completingRef.current = false;
    setState((prev) => {
      if (prev.activeTimer.mode === mode) return prev;
      const presetList = mode === 'focus' ? TIMER_PRESETS : BREAK_PRESETS;
      const currentMinutes = Math.max(1, Math.round(prev.activeTimer.totalSeconds / 60));
      const matched = presetList.find((p) => p.minutes === currentMinutes) ?? presetList[0];
      return {
        ...prev,
        activeTimer: {
          ...prev.activeTimer,
          presetId: matched.id,
          mode: matched.mode,
          totalSeconds: matched.minutes * 60,
          remainingSeconds: matched.minutes * 60,
          status: 'idle',
          endTimeMs: null,
          startedAtMs: null,
        },
      };
    });
  }, []);

  const setCustomMinutes = useCallback((minutes: number, mode?: TimerMode) => {
    const clamped = Math.max(1, Math.min(120, Math.round(minutes)));
    completingRef.current = false;
    setState((prev) => {
      const targetMode = mode ?? prev.activeTimer.mode;
      const presetList = targetMode === 'focus' ? TIMER_PRESETS : BREAK_PRESETS;
      const matchingPreset = presetList.find((p) => p.minutes === clamped);
      return {
        ...prev,
        activeTimer: {
          ...prev.activeTimer,
          presetId: matchingPreset?.id ?? `custom-${targetMode}-${clamped}`,
          mode: targetMode,
          totalSeconds: clamped * 60,
          remainingSeconds: clamped * 60,
          status: 'idle',
          endTimeMs: null,
          startedAtMs: null,
        },
      };
    });
  }, []);

  const setTaskName = useCallback((taskName: string) => {
    setState((prev) => ({
      ...prev,
      activeTimer: {
        ...prev.activeTimer,
        taskName: taskName.slice(0, 48),
      },
    }));
  }, []);

  const finishTimerNow = useCallback((): PendingCelebration => {
    completingRef.current = true;
    const celebration = triggerCompletion(stateRef.current);
    return celebration;
  }, [triggerCompletion]);

  const applyAction = useCallback((fn: (s: FocusCatState) => ActionResult): ActionResult => {
    const result = fn(stateRef.current);
    if (result.ok) {
      stateRef.current = result.state;
      setState(result.state);
    }
    return result;
  }, []);

  const unlockCat = useCallback((catId: CatId) => applyAction((s) => unlockCatDomain(s, catId)), [applyAction]);
  const selectActiveCat = useCallback((catId: CatId) => applyAction((s) => selectActiveCatDomain(s, catId)), [applyAction]);
  const customizeCat = useCallback(
    (
      catId: CatId,
      patch: { accessoryId?: AccessoryId | null; collarColorId?: string; nickname?: string },
    ) => applyAction((s) => customizeCatDomain(s, catId, patch)),
    [applyAction],
  );
  const purchaseItem = useCallback((itemId: ShopItemId) => applyAction((s) => purchaseShopItemDomain(s, itemId)), [applyAction]);
  const toggleGardenItem = useCallback((itemId: ShopItemId) => applyAction((s) => toggleGardenItemPlacedDomain(s, itemId)), [applyAction]);
  const sendCatToGarden = useCallback((catId: CatId) => applyAction((s) => sendCatToGardenDomain(s, catId)), [applyAction]);
  const petCat = useCallback((catId: CatId) => applyAction((s) => petGardenCatDomain(s, catId)), [applyAction]);
  const feedCat = useCallback(
    (catId: CatId, foodId: FoodId) => applyAction((s) => feedCatDomain(s, catId, foodId)),
    [applyAction],
  );
  const getCatVitality = useCallback((cat: OwnedCatState) => computeCatVitality(cat), []);

  const clearCelebration = useCallback(() => {
    setState((prev) => ({ ...prev, lastCelebration: null }));
  }, []);

  const setTheme = useCallback((themeId: ThemeId) => {
    setState((prev) => {
      const next = { ...prev, themeId };
      stateRef.current = next;
      return next;
    });
  }, []);

  const setAppearance = useCallback((appearance: AppearanceMode) => {
    setState((prev) => {
      const next = { ...prev, appearance };
      stateRef.current = next;
      return next;
    });
  }, []);

  const toggleAppearance = useCallback(() => {
    setState((prev) => {
      const next: FocusCatState = {
        ...prev,
        appearance: prev.appearance === 'night' ? 'day' : 'night',
      };
      stateRef.current = next;
      return next;
    });
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setState((prev) => {
      const next = { ...prev, soundEnabled: enabled };
      stateRef.current = next;
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      stateRef.current = next;
      return next;
    });
  }, []);

  const setKeepScreenAwake = useCallback((enabled: boolean) => {
    setState((prev) => {
      const next = { ...prev, keepScreenAwake: enabled };
      stateRef.current = next;
      return next;
    });
  }, []);

  const toggleKeepScreenAwake = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, keepScreenAwake: !prev.keepScreenAwake };
      stateRef.current = next;
      return next;
    });
  }, []);

  const setUserName = useCallback((name: string) => {
    const cleaned = name.trim().slice(0, 24);
    setState((prev) => {
      const next = { ...prev, userName: cleaned, onboardingCompleted: true };
      stateRef.current = next;
      return next;
    });
  }, []);

  const setAvatarId = useCallback((avatarId: AvatarId) => {
    setState((prev) => {
      const next = { ...prev, avatarId };
      stateRef.current = next;
      return next;
    });
  }, []);

  const completeOnboarding = useCallback((name?: string, avatarId?: AvatarId) => {
    setState((prev) => {
      const cleaned = typeof name === 'string' ? name.trim().slice(0, 24) : prev.userName;
      const next = {
        ...prev,
        userName: cleaned,
        avatarId: avatarId ?? prev.avatarId,
        onboardingCompleted: true,
      };
      stateRef.current = next;
      return next;
    });
  }, []);

  const deleteSession = useCallback((sessionId: string) => {
    setState((prev) => {
      const next = deleteSessionDomain(prev, sessionId);
      stateRef.current = next;
      return next;
    });
  }, []);

  const clearSessions = useCallback(() => {
    setState((prev) => {
      const next = clearAllSessionsDomain(prev);
      stateRef.current = next;
      return next;
    });
  }, []);

  const awardBonusFish = useCallback((amount: number) => {
    const safe = Math.max(0, Math.floor(amount));
    if (safe <= 0) return;
    setState((prev) => {
      const next = {
        ...prev,
        fish: prev.fish + safe,
        totalFishEarned: prev.totalFishEarned + safe,
      };
      stateRef.current = next;
      return next;
    });
  }, []);

  const toggleLifeModule = useCallback((key: keyof LifeModulesConfig) => {
    setState((prev) => {
      const next = {
        ...prev,
        lifeModules: {
          ...prev.lifeModules,
          [key]: !prev.lifeModules[key],
        },
      };
      stateRef.current = next;
      return next;
    });
  }, []);

  const importFocusState = useCallback((nextState: FocusCatState) => {
    stateRef.current = nextState;
    setState(nextState);
    void AsyncStorage.setItem(STORAGE_KEY, serializeState(nextState)).catch(() => {});
  }, []);

  const value = useMemo<FocusCatContextValue>(() => {
    const unlockedCats = getUnlockedCats(state);
    const gardenCats = getGardenCats(state);
    const activeCat = state.cats[state.activeCatId] ?? unlockedCats[0];
    const todaySummary = getTodaySummary(state);
    const palette = resolvePalette(state.themeId, state.appearance);

    return {
      hydrated,
      state,
      activeCat,
      unlockedCats,
      gardenCats,
      todaySummary,
      remainingSeconds,
      startTimer,
      pauseTimer,
      resetTimer,
      selectPreset,
      setTimerMode,
      setCustomMinutes,
      setTaskName,
      finishTimerNow,
      unlockCat,
      selectActiveCat,
      customizeCat,
      purchaseItem,
      toggleGardenItem,
      sendCatToGarden,
      petCat,
      feedCat,
      getCatVitality,
      clearCelebration,
      palette,
      isNight: state.appearance === 'night',
      setTheme,
      setAppearance,
      toggleAppearance,
      setSoundEnabled,
      toggleSound,
      setKeepScreenAwake,
      toggleKeepScreenAwake,
      setUserName,
      setAvatarId,
      completeOnboarding,
      deleteSession,
      clearSessions,
      awardBonusFish,
      toggleLifeModule,
      importFocusState,
    };
  }, [
    hydrated,
    state,
    remainingSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
    selectPreset,
    setTimerMode,
    setCustomMinutes,
    setTaskName,
    finishTimerNow,
    unlockCat,
    selectActiveCat,
    customizeCat,
    purchaseItem,
    toggleGardenItem,
    sendCatToGarden,
    petCat,
    feedCat,
    getCatVitality,
    clearCelebration,
    setTheme,
    setAppearance,
    toggleAppearance,
    setSoundEnabled,
    toggleSound,
    setKeepScreenAwake,
    toggleKeepScreenAwake,
    setUserName,
    setAvatarId,
    completeOnboarding,
    deleteSession,
    clearSessions,
    awardBonusFish,
    toggleLifeModule,
    importFocusState,
  ]);

  return <FocusCatContext.Provider value={value}>{children}</FocusCatContext.Provider>;
}

export function useFocusCat() {
  const ctx = useContext(FocusCatContext);
  if (!ctx) throw new Error('useFocusCat must be used inside FocusCatProvider');
  return ctx;
}

export function useTheme() {
  const { palette, isNight, state, setTheme, setAppearance, toggleAppearance } = useFocusCat();
  return {
    colors: palette,
    isNight,
    themeId: state.themeId,
    appearance: state.appearance,
    setTheme,
    setAppearance,
    toggleAppearance,
  };
}
