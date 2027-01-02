import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  computeSalahStreak,
  createEmptyDaySalah,
  getDailyReflection,
  getMonthlyFastCount,
  getTotalFastCount,
  setFastEntry as setFastEntryDomain,
  setPrayerStatus as setPrayerStatusDomain,
  togglePrayerSunnah as togglePrayerSunnahDomain,
  type DailyReflection,
  type DaySalahLog,
  type FastEntry,
  type FastEntryPatch,
  type PrayerName,
  type PrayerStatus,
} from '@/domain/deen';
import {
  addDebtRecord,
  addFinanceTransaction,
  addRecurringBill as addRecurringBillDomain,
  addSavingsGoal as addSavingsGoalDomain,
  createEmptyFinanceState,
  deleteDebtRecord,
  deleteFinanceTransaction,
  deleteRecurringBill as deleteRecurringBillDomain,
  deleteSavingsGoal as deleteSavingsGoalDomain,
  logRecurringBillForMonth,
  recordDebtPayment as recordDebtPaymentDomain,
  recordSavingsMove as recordSavingsMoveDomain,
  reopenDebt as reopenDebtDomain,
  setCategoryBudget as setCategoryBudgetDomain,
  setFinanceCurrency as setFinanceCurrencyDomain,
  setMonthlyBudget as setMonthlyBudgetDomain,
  settleDebtFull,
  syncDueRecurringBills,
  updateFinanceTransaction,
  updateSavingsGoal as updateSavingsGoalDomain,
  type AddDebtInput,
  type AddFinanceTransactionInput,
  type AddRecurringBillInput,
  type AddSavingsGoalInput,
  type DebtPaymentOptions,
  type FinanceCategoryId,
  type FinanceState,
  type SavingsMoveKind,
  type UpdateFinanceTransactionPatch,
  type UpdateSavingsGoalPatch,
} from '@/domain/finance';
import {
  computeDayHabitRewardEstimate,
  computeSalahReward,
  countCompletedHabitsOnDay,
  createHabit as createHabitDomain,
  deleteHabit as deleteHabitDomain,
  settlePendingHabitRewards,
  toggleHabitForDay,
  updateHabit as updateHabitDomain,
  type CreateHabitInput,
  type HabitItem,
  type UpdateHabitPatch,
} from '@/domain/habits';
import {
  clearCompletedTodos as clearCompletedTodosDomain,
  createNote,
  createReminder,
  createTodo,
  deleteNote as deleteNoteDomain,
  deleteReminder as deleteReminderDomain,
  deleteTodo as deleteTodoDomain,
  duplicateNote as duplicateNoteDomain,
  formatDayKey,
  toggleNoteChecklistItem as toggleNoteChecklistItemDomain,
  toggleNotePin as toggleNotePinDomain,
  toggleTodo as toggleTodoDomain,
  updateNote as updateNoteDomain,
  updateReminder as updateReminderDomain,
  updateTodo as updateTodoDomain,
  type CreateNoteInput,
  type CreateReminderInput,
  type CreateTodoInput,
  type NoteItem,
  type ReminderItem,
  type TodoItem,
  type UpdateNotePatch,
  type UpdateReminderPatch,
  type UpdateTodoPatch,
} from '@/domain/notes';
import {
  addExpenseToTrip,
  addMemberToTrip,
  createTrip as createTripDomain,
  deleteExpenseFromTrip,
  recordSettlement as recordSettlementDomain,
  removeMemberFromTrip,
  type AddExpenseInput,
  type SplitTrip,
} from '@/domain/split';

export const LIFE_STORAGE_KEY = '@focuscat/life/v1';

export interface LifeState {
  version: number;
  notes: NoteItem[];
  todos: TodoItem[];
  reminders: ReminderItem[];
  salahByDay: Record<string, DaySalahLog>;
  fastingByDay: Record<string, FastEntry>;
  bookmarkedReflectionIds: string[];
  trips: SplitTrip[];
  finance: FinanceState;
  habits: HabitItem[];
  salahRewardedKeys: Record<string, true>;
  habitRewardedKeys: Record<string, true>;
}

export interface LifeActionResult {
  ok: boolean;
  error?: string;
}

export interface LifeContextValue {
  hydrated: boolean;
  state: LifeState;
  todayDayKey: string;
  dailyReflection: DailyReflection;
  todaySalah: DaySalahLog;
  salahStreak: number;
  monthlyFastCount: number;
  totalFastCount: number;

  // Notes (Google Keep-style)
  notes: NoteItem[];
  addNote: (input?: CreateNoteInput) => NoteItem;
  updateNote: (noteId: string, patch: UpdateNotePatch) => void;
  toggleNotePin: (noteId: string) => void;
  toggleNoteChecklistItem: (noteId: string, itemId: string) => void;
  duplicateNote: (noteId: string) => void;
  deleteNote: (noteId: string) => void;

  // To-Do Tasks
  todos: TodoItem[];
  addTodo: (input: CreateTodoInput) => TodoItem | null;
  toggleTodo: (todoId: string) => void;
  updateTodo: (todoId: string, patch: UpdateTodoPatch) => void;
  deleteTodo: (todoId: string) => void;
  clearCompletedTodos: () => void;

  // Reminders (Birthdays, Anniversaries & Events)
  reminders: ReminderItem[];
  addReminder: (input: CreateReminderInput) => ReminderItem | null;
  updateReminder: (reminderId: string, patch: UpdateReminderPatch) => void;
  deleteReminder: (reminderId: string) => void;

  // Deen: Reflections, Salah & Fasting
  salahByDay: Record<string, DaySalahLog>;
  fastingByDay: Record<string, FastEntry>;
  bookmarkedReflectionIds: string[];
  toggleReflectionBookmark: (reflectionId: string) => void;
  setPrayerStatus: (
    dayKey: string,
    prayer: PrayerName,
    status: PrayerStatus,
  ) => { fishAwarded: number; allFiveBonus: boolean };
  togglePrayerSunnah: (dayKey: string, prayer: PrayerName) => void;
  setFastEntry: (dayKey: string, patch: FastEntryPatch) => void;

  // Habits & Idempotent Fish Reward Ledgers
  habits: HabitItem[];
  salahRewardedKeys: Record<string, true>;
  habitRewardedKeys: Record<string, true>;
  pendingTodayHabitFish: number;
  addHabit: (input: CreateHabitInput) => HabitItem | null;
  updateHabit: (habitId: string, patch: UpdateHabitPatch) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitCompletion: (
    habitId: string,
    dayKey: string,
  ) => { completed: boolean; estimatedDayFish: number; dayKey: string };
  claimPendingHabitRewards: () => {
    fishAwarded: number;
    dayFish: number;
    milestoneFish: number;
    settledDays: string[];
  };

  // Split: Friends & Trips
  trips: SplitTrip[];
  createTrip: (name: string, currencySymbol: string, memberNames?: string[]) => SplitTrip;
  deleteTrip: (tripId: string) => void;
  addTripMember: (tripId: string, name: string) => LifeActionResult;
  removeTripMember: (tripId: string, memberId: string) => LifeActionResult;
  addTripExpense: (tripId: string, input: AddExpenseInput) => LifeActionResult;
  deleteTripExpense: (tripId: string, expenseId: string) => void;
  recordTripSettlement: (
    tripId: string,
    fromId: string,
    toId: string,
    amount: number,
    dayKey: string,
    note?: string,
  ) => LifeActionResult;

  // Personal Finance Manager
  finance: FinanceState;
  addTransaction: (input: AddFinanceTransactionInput) => LifeActionResult;
  updateTransaction: (txId: string, patch: UpdateFinanceTransactionPatch) => void;
  deleteTransaction: (txId: string) => void;
  setMonthlyBudget: (amount: number | null) => void;
  setCategoryBudget: (categoryId: FinanceCategoryId, amount: number | null) => void;
  setFinanceCurrency: (symbol: string) => void;
  addRecurringBill: (input: AddRecurringBillInput) => LifeActionResult;
  deleteRecurringBill: (billId: string) => void;
  logRecurringBill: (billId: string, yearMonth: string) => LifeActionResult;

  // Personal IOU / Debts
  addDebt: (input: AddDebtInput) => LifeActionResult;
  recordDebtPayment: (
    debtId: string,
    paymentAmount: number,
    options?: DebtPaymentOptions,
  ) => LifeActionResult;
  settleDebt: (debtId: string, options?: DebtPaymentOptions) => void;
  reopenDebt: (debtId: string) => void;
  deleteDebt: (debtId: string) => void;

  // Dedicated Savings Goals
  addSavingsGoal: (input: AddSavingsGoalInput) => LifeActionResult;
  updateSavingsGoal: (goalId: string, patch: UpdateSavingsGoalPatch) => void;
  deleteSavingsGoal: (goalId: string) => void;
  recordSavingsMove: (
    goalId: string,
    kind: SavingsMoveKind,
    amount: number,
    dayKey: string,
    note?: string,
  ) => LifeActionResult;

  // Offline phone-to-phone backup restore
  importLifeState: (nextState: LifeState) => void;
}

const LIFE_STATE_VERSION = 1;

function createSeedLifeState(nowIso = new Date().toISOString()): LifeState {
  return {
    version: LIFE_STATE_VERSION,
    notes: [
      createNote(
        {
          id: 'welcome-note',
          title: 'Welcome to Notes',
          body: 'Keep quick thoughts, pin favorites to the top, add checklists, and pick cozy pastel colors.',
          checklist: [
            { id: 'welcome-chk-1', text: 'Tap a note to edit or color it', done: false },
            { id: 'welcome-chk-2', text: 'Pin important notes to the top', done: false },
          ],
          color: 'honey',
          pinned: true,
          labels: ['Tips'],
        },
        nowIso,
      ),
    ],
    todos: [],
    reminders: [],
    salahByDay: {},
    fastingByDay: {},
    bookmarkedReflectionIds: [],
    trips: [],
    finance: createEmptyFinanceState('₹'),
    habits: [],
    salahRewardedKeys: {},
    habitRewardedKeys: {},
  };
}

function createEmptyLifeState(): LifeState {
  return {
    version: LIFE_STATE_VERSION,
    notes: [],
    todos: [],
    reminders: [],
    salahByDay: {},
    fastingByDay: {},
    bookmarkedReflectionIds: [],
    trips: [],
    finance: createEmptyFinanceState('₹'),
    habits: [],
    salahRewardedKeys: {},
    habitRewardedKeys: {},
  };
}

function deserializeRewardedKeys(raw: unknown): Record<string, true> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, true> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (value === true) {
      out[key] = true;
    }
  }
  return out;
}

function deserializeFinanceState(raw: unknown): FinanceState {
  const empty = createEmptyFinanceState('₹');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return empty;
  }
  const obj = raw as Partial<FinanceState>;
  return {
    currencySymbol:
      typeof obj.currencySymbol === 'string' && obj.currencySymbol.trim()
        ? obj.currencySymbol.trim()
        : empty.currencySymbol,
    monthlyBudget:
      typeof obj.monthlyBudget === 'number' && Number.isFinite(obj.monthlyBudget) && obj.monthlyBudget > 0
        ? obj.monthlyBudget
        : null,
    categoryBudgets:
      obj.categoryBudgets && typeof obj.categoryBudgets === 'object' && !Array.isArray(obj.categoryBudgets)
        ? obj.categoryBudgets
        : empty.categoryBudgets,
    transactions: Array.isArray(obj.transactions) ? obj.transactions : empty.transactions,
    recurringBills: Array.isArray(obj.recurringBills) ? obj.recurringBills : empty.recurringBills,
    debts: Array.isArray(obj.debts) ? obj.debts : empty.debts,
    savingsGoals: Array.isArray(obj.savingsGoals) ? obj.savingsGoals : empty.savingsGoals,
  };
}

export function deserializeLifeState(raw: string | null | undefined): LifeState {
  if (raw === null || raw === undefined) {
    return createSeedLifeState();
  }
  if (typeof raw !== 'string' || !raw.trim()) {
    return createSeedLifeState();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LifeState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return createSeedLifeState();
    }
    const empty = createEmptyLifeState();
    return {
      version: LIFE_STATE_VERSION,
      notes: Array.isArray(parsed.notes) ? parsed.notes : empty.notes,
      todos: Array.isArray(parsed.todos) ? parsed.todos : empty.todos,
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : empty.reminders,
      salahByDay:
        parsed.salahByDay && typeof parsed.salahByDay === 'object' && !Array.isArray(parsed.salahByDay)
          ? parsed.salahByDay
          : empty.salahByDay,
      fastingByDay:
        parsed.fastingByDay && typeof parsed.fastingByDay === 'object' && !Array.isArray(parsed.fastingByDay)
          ? parsed.fastingByDay
          : empty.fastingByDay,
      bookmarkedReflectionIds: Array.isArray(parsed.bookmarkedReflectionIds)
        ? Array.from(
            new Set(parsed.bookmarkedReflectionIds.filter((id): id is string => typeof id === 'string')),
          )
        : empty.bookmarkedReflectionIds,
      trips: Array.isArray(parsed.trips) ? parsed.trips : empty.trips,
      finance: deserializeFinanceState(parsed.finance),
      habits: Array.isArray(parsed.habits) ? parsed.habits : empty.habits,
      salahRewardedKeys: deserializeRewardedKeys(parsed.salahRewardedKeys),
      habitRewardedKeys: deserializeRewardedKeys(parsed.habitRewardedKeys),
    };
  } catch {
    return createSeedLifeState();
  }
}

const LifeContext = createContext<LifeContextValue | null>(null);

export function LifeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LifeState>(() => createSeedLifeState());
  const [hydrated, setHydrated] = useState(false);
  const [todayDayKey, setTodayDayKey] = useState(() => formatDayKey(new Date()));

  const stateRef = useRef(state);
  stateRef.current = state;

  // Keep todayDayKey fresh if the app stays open across midnight
  useEffect(() => {
    const interval = setInterval(() => {
      const next = formatDayKey(new Date());
      setTodayDayKey((prev) => (prev === next ? prev : next));
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Hydrate from separate AsyncStorage key (@focuscat/life/v1)
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LIFE_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const restored = deserializeLifeState(raw);
        const currentToday = formatDayKey(new Date());
        const synced = syncDueRecurringBills(restored.finance, currentToday);
        const nextState =
          synced.loggedCount > 0 ? { ...restored, finance: synced.state } : restored;
        stateRef.current = nextState;
        setState(nextState);
      })
      .catch(() => {
        // Keep clean initial seed state on storage error
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced persist whenever state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    const handle = setTimeout(() => {
      void AsyncStorage.setItem(LIFE_STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 120);
    return () => clearTimeout(handle);
  }, [state, hydrated]);

  const commit = useCallback((updater: (prev: LifeState) => LifeState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  // Auto-log due recurring bills whenever todayDayKey rolls forward after hydration
  useEffect(() => {
    if (!hydrated) return;
    const synced = syncDueRecurringBills(stateRef.current.finance, todayDayKey);
    if (synced.loggedCount > 0) {
      commit((prev) => {
        const latest = syncDueRecurringBills(prev.finance, todayDayKey);
        return latest.loggedCount > 0 ? { ...prev, finance: latest.state } : prev;
      });
    }
  }, [hydrated, todayDayKey, commit]);

  // --- Notes ---
  const addNote = useCallback(
    (input: CreateNoteInput = {}): NoteItem => {
      const note = createNote(input);
      commit((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
      return note;
    },
    [commit],
  );

  const updateNote = useCallback(
    (noteId: string, patch: UpdateNotePatch) => {
      commit((prev) => ({ ...prev, notes: updateNoteDomain(prev.notes, noteId, patch) }));
    },
    [commit],
  );

  const toggleNotePin = useCallback(
    (noteId: string) => {
      commit((prev) => ({ ...prev, notes: toggleNotePinDomain(prev.notes, noteId) }));
    },
    [commit],
  );

  const toggleNoteChecklistItem = useCallback(
    (noteId: string, itemId: string) => {
      commit((prev) => ({
        ...prev,
        notes: toggleNoteChecklistItemDomain(prev.notes, noteId, itemId),
      }));
    },
    [commit],
  );

  const duplicateNote = useCallback(
    (noteId: string) => {
      commit((prev) => ({ ...prev, notes: duplicateNoteDomain(prev.notes, noteId) }));
    },
    [commit],
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      commit((prev) => ({ ...prev, notes: deleteNoteDomain(prev.notes, noteId) }));
    },
    [commit],
  );

  // --- To-Do Tasks ---
  const addTodo = useCallback(
    (input: CreateTodoInput): TodoItem | null => {
      if (!input.title.trim()) return null;
      const todo = createTodo(input);
      commit((prev) => ({ ...prev, todos: [todo, ...prev.todos] }));
      return todo;
    },
    [commit],
  );

  const toggleTodo = useCallback(
    (todoId: string) => {
      commit((prev) => ({ ...prev, todos: toggleTodoDomain(prev.todos, todoId) }));
    },
    [commit],
  );

  const updateTodo = useCallback(
    (todoId: string, patch: UpdateTodoPatch) => {
      commit((prev) => ({ ...prev, todos: updateTodoDomain(prev.todos, todoId, patch) }));
    },
    [commit],
  );

  const deleteTodo = useCallback(
    (todoId: string) => {
      commit((prev) => ({ ...prev, todos: deleteTodoDomain(prev.todos, todoId) }));
    },
    [commit],
  );

  const clearCompletedTodos = useCallback(() => {
    commit((prev) => ({ ...prev, todos: clearCompletedTodosDomain(prev.todos) }));
  }, [commit]);

  // --- Reminders ---
  const addReminder = useCallback(
    (input: CreateReminderInput): ReminderItem | null => {
      if (!input.title.trim() || !input.dateKey.trim()) return null;
      const reminder = createReminder(input);
      commit((prev) => ({ ...prev, reminders: [reminder, ...prev.reminders] }));
      return reminder;
    },
    [commit],
  );

  const updateReminder = useCallback(
    (reminderId: string, patch: UpdateReminderPatch) => {
      commit((prev) => ({
        ...prev,
        reminders: updateReminderDomain(prev.reminders, reminderId, patch),
      }));
    },
    [commit],
  );

  const deleteReminder = useCallback(
    (reminderId: string) => {
      commit((prev) => ({
        ...prev,
        reminders: deleteReminderDomain(prev.reminders, reminderId),
      }));
    },
    [commit],
  );

  // --- Deen ---
  const toggleReflectionBookmark = useCallback(
    (reflectionId: string) => {
      commit((prev) => {
        const exists = prev.bookmarkedReflectionIds.includes(reflectionId);
        const bookmarkedReflectionIds = exists
          ? prev.bookmarkedReflectionIds.filter((id) => id !== reflectionId)
          : [reflectionId, ...prev.bookmarkedReflectionIds];
        return { ...prev, bookmarkedReflectionIds };
      });
    },
    [commit],
  );

  const setPrayerStatus = useCallback(
    (
      dayKey: string,
      prayer: PrayerName,
      status: PrayerStatus,
    ): { fishAwarded: number; allFiveBonus: boolean } => {
      const prev = stateRef.current;
      const nextSalahByDay = setPrayerStatusDomain(
        prev.salahByDay,
        dayKey,
        prayer,
        status,
      );
      const dayLogAfter = nextSalahByDay[dayKey] ?? createEmptyDaySalah();
      const reward = computeSalahReward(
        dayKey,
        prayer,
        status,
        dayLogAfter,
        prev.salahRewardedKeys,
      );
      const nextState: LifeState = {
        ...prev,
        salahByDay: nextSalahByDay,
        salahRewardedKeys: reward.updatedRewardedKeys,
      };
      stateRef.current = nextState;
      setState(nextState);
      return {
        fishAwarded: reward.fishAwarded,
        allFiveBonus: reward.allFiveBonus,
      };
    },
    [],
  );

  // --- Habits ---
  const addHabit = useCallback(
    (input: CreateHabitInput): HabitItem | null => {
      if (!input.title.trim()) return null;
      const habit = createHabitDomain(input);
      commit((prev) => ({ ...prev, habits: [habit, ...prev.habits] }));
      return habit;
    },
    [commit],
  );

  const updateHabit = useCallback(
    (habitId: string, patch: UpdateHabitPatch) => {
      commit((prev) => ({
        ...prev,
        habits: updateHabitDomain(prev.habits, habitId, patch),
      }));
    },
    [commit],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      commit((prev) => ({
        ...prev,
        habits: deleteHabitDomain(prev.habits, habitId),
      }));
    },
    [commit],
  );

  const toggleHabitCompletion = useCallback(
    (
      habitId: string,
      dayKey: string,
    ): { completed: boolean; estimatedDayFish: number; dayKey: string } => {
      const prev = stateRef.current;
      const toggled = toggleHabitForDay(prev.habits, habitId, dayKey);
      if (!toggled.habit) {
        return {
          completed: false,
          estimatedDayFish: computeDayHabitRewardEstimate(
            countCompletedHabitsOnDay(prev.habits, dayKey),
          ),
          dayKey,
        };
      }
      const nextState: LifeState = {
        ...prev,
        habits: toggled.habits,
      };
      stateRef.current = nextState;
      setState(nextState);
      return {
        completed: toggled.completed,
        estimatedDayFish: computeDayHabitRewardEstimate(
          countCompletedHabitsOnDay(toggled.habits, dayKey),
        ),
        dayKey,
      };
    },
    [],
  );

  const claimPendingHabitRewards = useCallback((): {
    fishAwarded: number;
    dayFish: number;
    milestoneFish: number;
    settledDays: string[];
  } => {
    const prev = stateRef.current;
    const result = settlePendingHabitRewards(
      prev.habits,
      todayDayKey,
      prev.habitRewardedKeys,
    );
    if (result.fishAwarded > 0) {
      const nextState: LifeState = {
        ...prev,
        habitRewardedKeys: result.updatedRewardedKeys,
      };
      stateRef.current = nextState;
      setState(nextState);
    }
    return {
      fishAwarded: result.fishAwarded,
      dayFish: result.dayFish,
      milestoneFish: result.milestoneFish,
      settledDays: result.settledDays,
    };
  }, [todayDayKey]);

  const togglePrayerSunnah = useCallback(
    (dayKey: string, prayer: PrayerName) => {
      commit((prev) => ({
        ...prev,
        salahByDay: togglePrayerSunnahDomain(prev.salahByDay, dayKey, prayer),
      }));
    },
    [commit],
  );

  const setFastEntry = useCallback(
    (dayKey: string, patch: FastEntryPatch) => {
      commit((prev) => ({
        ...prev,
        fastingByDay: setFastEntryDomain(prev.fastingByDay, dayKey, patch),
      }));
    },
    [commit],
  );

  // --- Split ---
  const createTrip = useCallback(
    (name: string, currencySymbol: string, memberNames: string[] = []): SplitTrip => {
      const trip = createTripDomain(name, currencySymbol, memberNames);
      commit((prev) => ({ ...prev, trips: [trip, ...prev.trips] }));
      return trip;
    },
    [commit],
  );

  const deleteTrip = useCallback(
    (tripId: string) => {
      commit((prev) => ({ ...prev, trips: prev.trips.filter((t) => t.id !== tripId) }));
    },
    [commit],
  );

  const applyTripMutation = useCallback(
    (
      tripId: string,
      fn: (trip: SplitTrip) => { ok: boolean; trip: SplitTrip; error?: string },
    ): LifeActionResult => {
      const target = stateRef.current.trips.find((t) => t.id === tripId);
      if (!target) {
        return { ok: false, error: 'Trip not found.' };
      }
      const result = fn(target);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({
        ...prev,
        trips: prev.trips.map((t) => (t.id === tripId ? result.trip : t)),
      }));
      return { ok: true };
    },
    [commit],
  );

  const addTripMember = useCallback(
    (tripId: string, name: string): LifeActionResult =>
      applyTripMutation(tripId, (trip) => addMemberToTrip(trip, name)),
    [applyTripMutation],
  );

  const removeTripMember = useCallback(
    (tripId: string, memberId: string): LifeActionResult =>
      applyTripMutation(tripId, (trip) => removeMemberFromTrip(trip, memberId)),
    [applyTripMutation],
  );

  const addTripExpense = useCallback(
    (tripId: string, input: AddExpenseInput): LifeActionResult =>
      applyTripMutation(tripId, (trip) => addExpenseToTrip(trip, input)),
    [applyTripMutation],
  );

  const deleteTripExpense = useCallback(
    (tripId: string, expenseId: string) => {
      commit((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId ? deleteExpenseFromTrip(t, expenseId) : t,
        ),
      }));
    },
    [commit],
  );

  const recordTripSettlement = useCallback(
    (
      tripId: string,
      fromId: string,
      toId: string,
      amount: number,
      dayKey: string,
      note?: string,
    ): LifeActionResult =>
      applyTripMutation(tripId, (trip) =>
        recordSettlementDomain(trip, fromId, toId, amount, dayKey, note),
      ),
    [applyTripMutation],
  );

  // --- Finance ---
  const addTransaction = useCallback(
    (input: AddFinanceTransactionInput): LifeActionResult => {
      const result = addFinanceTransaction(stateRef.current.finance, input);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit],
  );

  const updateTransaction = useCallback(
    (txId: string, patch: UpdateFinanceTransactionPatch) => {
      commit((prev) => ({
        ...prev,
        finance: updateFinanceTransaction(prev.finance, txId, patch),
      }));
    },
    [commit],
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      commit((prev) => ({
        ...prev,
        finance: deleteFinanceTransaction(prev.finance, txId),
      }));
    },
    [commit],
  );

  const setMonthlyBudget = useCallback(
    (amount: number | null) => {
      commit((prev) => ({
        ...prev,
        finance: setMonthlyBudgetDomain(prev.finance, amount),
      }));
    },
    [commit],
  );

  const setCategoryBudget = useCallback(
    (categoryId: FinanceCategoryId, amount: number | null) => {
      commit((prev) => ({
        ...prev,
        finance: setCategoryBudgetDomain(prev.finance, categoryId, amount),
      }));
    },
    [commit],
  );

  const setFinanceCurrency = useCallback(
    (symbol: string) => {
      commit((prev) => ({
        ...prev,
        finance: setFinanceCurrencyDomain(prev.finance, symbol),
      }));
    },
    [commit],
  );

  const addRecurringBill = useCallback(
    (input: AddRecurringBillInput): LifeActionResult => {
      const result = addRecurringBillDomain(
        stateRef.current.finance,
        input,
        new Date().toISOString(),
        todayDayKey,
      );
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit, todayDayKey],
  );

  const deleteRecurringBill = useCallback(
    (billId: string) => {
      commit((prev) => ({
        ...prev,
        finance: deleteRecurringBillDomain(prev.finance, billId),
      }));
    },
    [commit],
  );

  const logRecurringBill = useCallback(
    (billId: string, yearMonth: string): LifeActionResult => {
      const result = logRecurringBillForMonth(
        stateRef.current.finance,
        billId,
        yearMonth,
        todayDayKey,
      );
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit, todayDayKey],
  );

  // --- Personal IOU / Debts ---
  const addDebt = useCallback(
    (input: AddDebtInput): LifeActionResult => {
      const result = addDebtRecord(stateRef.current.finance, input);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit],
  );

  const recordDebtPayment = useCallback(
    (debtId: string, paymentAmount: number, options?: DebtPaymentOptions): LifeActionResult => {
      const result = recordDebtPaymentDomain(
        stateRef.current.finance,
        debtId,
        paymentAmount,
        new Date().toISOString(),
        options,
      );
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit],
  );

  const settleDebt = useCallback(
    (debtId: string, options?: DebtPaymentOptions) => {
      commit((prev) => ({
        ...prev,
        finance: settleDebtFull(prev.finance, debtId, new Date().toISOString(), options),
      }));
    },
    [commit],
  );

  const reopenDebt = useCallback(
    (debtId: string) => {
      commit((prev) => ({
        ...prev,
        finance: reopenDebtDomain(prev.finance, debtId),
      }));
    },
    [commit],
  );

  const deleteDebt = useCallback(
    (debtId: string) => {
      commit((prev) => ({
        ...prev,
        finance: deleteDebtRecord(prev.finance, debtId),
      }));
    },
    [commit],
  );

  // --- Dedicated Savings Goals ---
  const addSavingsGoal = useCallback(
    (input: AddSavingsGoalInput): LifeActionResult => {
      const result = addSavingsGoalDomain(stateRef.current.finance, input);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit],
  );

  const updateSavingsGoal = useCallback(
    (goalId: string, patch: UpdateSavingsGoalPatch) => {
      commit((prev) => ({
        ...prev,
        finance: updateSavingsGoalDomain(prev.finance, goalId, patch),
      }));
    },
    [commit],
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      commit((prev) => ({
        ...prev,
        finance: deleteSavingsGoalDomain(prev.finance, goalId),
      }));
    },
    [commit],
  );

  const recordSavingsMove = useCallback(
    (
      goalId: string,
      kind: SavingsMoveKind,
      amount: number,
      dayKey: string,
      note?: string,
    ): LifeActionResult => {
      const result = recordSavingsMoveDomain(
        stateRef.current.finance,
        goalId,
        kind,
        amount,
        dayKey,
        note,
      );
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commit((prev) => ({ ...prev, finance: result.state }));
      return { ok: true };
    },
    [commit],
  );

  const importLifeState = useCallback((nextState: LifeState) => {
    stateRef.current = nextState;
    setState(nextState);
    void AsyncStorage.setItem(LIFE_STORAGE_KEY, JSON.stringify(nextState)).catch(() => {});
  }, []);

  const value = useMemo<LifeContextValue>(() => {
    const dailyReflection = getDailyReflection(todayDayKey, 'all');
    const todaySalah = state.salahByDay[todayDayKey] ?? createEmptyDaySalah();
    const salahStreak = computeSalahStreak(state.salahByDay, todayDayKey);
    const currentYearMonth = todayDayKey.slice(0, 7);
    const monthlyFastCount = getMonthlyFastCount(state.fastingByDay, currentYearMonth);
    const totalFastCount = getTotalFastCount(state.fastingByDay);
    const pendingTodayHabitFish = computeDayHabitRewardEstimate(
      countCompletedHabitsOnDay(state.habits, todayDayKey),
    );

    return {
      hydrated,
      state,
      todayDayKey,
      dailyReflection,
      todaySalah,
      salahStreak,
      monthlyFastCount,
      totalFastCount,

      notes: state.notes,
      addNote,
      updateNote,
      toggleNotePin,
      toggleNoteChecklistItem,
      duplicateNote,
      deleteNote,

      todos: state.todos,
      addTodo,
      toggleTodo,
      updateTodo,
      deleteTodo,
      clearCompletedTodos,

      reminders: state.reminders,
      addReminder,
      updateReminder,
      deleteReminder,

      salahByDay: state.salahByDay,
      fastingByDay: state.fastingByDay,
      bookmarkedReflectionIds: state.bookmarkedReflectionIds,
      toggleReflectionBookmark,
      setPrayerStatus,
      togglePrayerSunnah,
      setFastEntry,

      habits: state.habits,
      salahRewardedKeys: state.salahRewardedKeys,
      habitRewardedKeys: state.habitRewardedKeys,
      pendingTodayHabitFish,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      claimPendingHabitRewards,

      trips: state.trips,
      createTrip,
      deleteTrip,
      addTripMember,
      removeTripMember,
      addTripExpense,
      deleteTripExpense,
      recordTripSettlement,

      finance: state.finance,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      setMonthlyBudget,
      setCategoryBudget,
      setFinanceCurrency,
      addRecurringBill,
      deleteRecurringBill,
      logRecurringBill,

      addDebt,
      recordDebtPayment,
      settleDebt,
      reopenDebt,
      deleteDebt,

      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      recordSavingsMove,
      importLifeState,
    };
  }, [
    hydrated,
    state,
    todayDayKey,
    addNote,
    updateNote,
    toggleNotePin,
    toggleNoteChecklistItem,
    duplicateNote,
    deleteNote,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
    clearCompletedTodos,
    addReminder,
    updateReminder,
    deleteReminder,
    toggleReflectionBookmark,
    setPrayerStatus,
    togglePrayerSunnah,
    setFastEntry,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
    claimPendingHabitRewards,
    createTrip,
    deleteTrip,
    addTripMember,
    removeTripMember,
    addTripExpense,
    deleteTripExpense,
    recordTripSettlement,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthlyBudget,
    setCategoryBudget,
    setFinanceCurrency,
    addRecurringBill,
    deleteRecurringBill,
    logRecurringBill,
    addDebt,
    recordDebtPayment,
    settleDebt,
    reopenDebt,
    deleteDebt,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    recordSavingsMove,
    importLifeState,
  ]);

  return <LifeContext.Provider value={value}>{children}</LifeContext.Provider>;
}

export function useLife(): LifeContextValue {
  const ctx = useContext(LifeContext);
  if (!ctx) throw new Error('useLife must be used inside LifeProvider');
  return ctx;
}
