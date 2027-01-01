// Pure domain types, constants, and helpers for the Personal Finance Manager.

import { formatYearMonth } from './deen';
import { SPLIT_CURRENCIES, roundMoney } from './split';

export { SPLIT_CURRENCIES };

export type TransactionType = 'income' | 'expense';

export type FinanceAccount = 'cash' | 'bank' | 'card';

export type FinanceCategoryId =
  | 'salary'
  | 'freelance'
  | 'gift'
  | 'bonus'
  | 'refund'
  | 'income_other'
  | 'food'
  | 'groceries'
  | 'rent'
  | 'bills'
  | 'loan'
  | 'transport'
  | 'shopping'
  | 'health'
  | 'entertainment'
  | 'education'
  | 'travel'
  | 'expense_other';

export interface FinanceCategoryMeta {
  id: FinanceCategoryId;
  label: string;
  type: TransactionType;
  colorHex: string;
}

export const FINANCE_CATEGORIES: readonly FinanceCategoryMeta[] = [
  // Income (6)
  { id: 'salary', label: 'Salary', type: 'income', colorHex: '#7FB896' },
  { id: 'freelance', label: 'Freelance', type: 'income', colorHex: '#72B7B2' },
  { id: 'gift', label: 'Gift', type: 'income', colorHex: '#E0A3B8' },
  { id: 'bonus', label: 'Bonus', type: 'income', colorHex: '#E6BD68' },
  { id: 'refund', label: 'Refund', type: 'income', colorHex: '#89B2D9' },
  { id: 'income_other', label: 'Other Income', type: 'income', colorHex: '#A6C48A' },

  // Expense (12)
  { id: 'food', label: 'Food & Dining', type: 'expense', colorHex: '#E89B7C' },
  { id: 'groceries', label: 'Groceries', type: 'expense', colorHex: '#8CB89A' },
  { id: 'rent', label: 'Rent & Housing', type: 'expense', colorHex: '#B69ED6' },
  { id: 'bills', label: 'Bills & Utilities', type: 'expense', colorHex: '#8AB4D8' },
  { id: 'loan', label: 'Loan / EMI', type: 'expense', colorHex: '#9E8CC8' },
  { id: 'transport', label: 'Transport', type: 'expense', colorHex: '#7FC1B8' },
  { id: 'shopping', label: 'Shopping', type: 'expense', colorHex: '#E29EB2' },
  { id: 'health', label: 'Health', type: 'expense', colorHex: '#E59595' },
  { id: 'entertainment', label: 'Entertainment', type: 'expense', colorHex: '#C59CD9' },
  { id: 'education', label: 'Education', type: 'expense', colorHex: '#8FAEDB' },
  { id: 'travel', label: 'Travel', type: 'expense', colorHex: '#E4B865' },
  { id: 'expense_other', label: 'Other Expense', type: 'expense', colorHex: '#CFA280' },
];

export const FINANCE_CATEGORY_MAP: Record<FinanceCategoryId, FinanceCategoryMeta> =
  FINANCE_CATEGORIES.reduce(
    (acc, meta) => {
      acc[meta.id] = meta;
      return acc;
    },
    {} as Record<FinanceCategoryId, FinanceCategoryMeta>,
  );

export interface FinanceAccountMeta {
  id: FinanceAccount;
  label: string;
}

export const FINANCE_ACCOUNTS: readonly FinanceAccountMeta[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bank', label: 'UPI / Bank' },
  { id: 'card', label: 'Card' },
];

export interface FinanceTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: FinanceCategoryId;
  account: FinanceAccount;
  title: string;
  note?: string;
  dayKey: string;
  createdAt: string;
  linkedDebtId?: string;
  linkedBillId?: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  categoryId: FinanceCategoryId;
  account: FinanceAccount;
  dueDayOfMonth: number;
  lastLoggedMonth?: string | null;
  createdAt: string;
}

export type DebtDirection = 'owed_to_me' | 'i_owe';

export interface DebtRecord {
  id: string;
  direction: DebtDirection;
  personName: string;
  amount: number;
  paidAmount: number;
  reason: string;
  dayKey: string;
  dueDayKey?: string | null;
  note?: string;
  settled: boolean;
  createdAt: string;
  settledAt?: string | null;
  syncToFinance?: boolean;
}

export type SavingsMoveKind = 'deposit' | 'withdraw';

export interface SavingsDeposit {
  id: string;
  amount: number;
  kind: SavingsMoveKind;
  dayKey: string;
  note?: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number | null;
  currentAmount: number;
  colorHex: string;
  note?: string;
  deposits: SavingsDeposit[];
  createdAt: string;
}

export const SAVINGS_GOAL_COLORS: readonly string[] = [
  '#7FB896',
  '#8AB4D8',
  '#E4B865',
  '#C59CD9',
  '#E89B7C',
  '#7FC1B8',
];

export const SAVINGS_STARTER_GOALS: readonly {
  name: string;
  targetAmount: number;
  colorHex: string;
}[] = [
  { name: 'Emergency Fund', targetAmount: 50000, colorHex: '#7FB896' },
  { name: 'New Phone', targetAmount: 30000, colorHex: '#8AB4D8' },
  { name: 'Travel', targetAmount: 25000, colorHex: '#E4B865' },
  { name: 'Gold', targetAmount: 40000, colorHex: '#C59CD9' },
];

export interface AddSavingsGoalInput {
  id?: string;
  name: string;
  targetAmount?: number | null;
  initialAmount?: number;
  colorHex?: string;
  note?: string;
  dayKey?: string;
}

export interface UpdateSavingsGoalPatch {
  name?: string;
  targetAmount?: number | null;
  colorHex?: string;
  note?: string;
}

export interface SavingsActionResult {
  ok: boolean;
  state: FinanceState;
  goal?: SavingsGoal;
  error?: string;
}

export interface SavingsSummary {
  totalSaved: number;
  totalTarget: number;
  overallPct: number | null;
  depositedThisMonth: number;
  withdrawnThisMonth: number;
  netThisMonth: number;
  goalCount: number;
}

export interface FinanceState {
  currencySymbol: string;
  monthlyBudget: number | null;
  categoryBudgets: Partial<Record<FinanceCategoryId, number>>;
  transactions: FinanceTransaction[];
  recurringBills: RecurringBill[];
  debts: DebtRecord[];
  savingsGoals: SavingsGoal[];
}

export interface AddDebtInput {
  id?: string;
  direction: DebtDirection;
  personName: string;
  amount: number;
  reason?: string;
  dayKey: string;
  dueDayKey?: string | null;
  note?: string;
  syncToFinance?: boolean;
  account?: FinanceAccount;
}

export interface DebtPaymentOptions {
  account?: FinanceAccount;
  dayKey?: string;
}

export interface DebtActionResult {
  ok: boolean;
  state: FinanceState;
  debt?: DebtRecord;
  error?: string;
}

export interface PersonDebtSummary {
  personKey: string;
  personName: string;
  owedToMe: number;
  iOwe: number;
  net: number;
  openCount: number;
}

export interface DebtSummary {
  totalOwedToMe: number;
  totalIOwe: number;
  netDebt: number;
  openOwedToMe: DebtRecord[];
  openIOwe: DebtRecord[];
  settledDebts: DebtRecord[];
  byPerson: PersonDebtSummary[];
}

export interface AddFinanceTransactionInput {
  id?: string;
  type: TransactionType;
  amount: number;
  categoryId: FinanceCategoryId;
  account: FinanceAccount;
  title: string;
  note?: string;
  dayKey: string;
  linkedDebtId?: string;
  linkedBillId?: string;
}

export type UpdateFinanceTransactionPatch = Partial<
  Pick<
    FinanceTransaction,
    'type' | 'amount' | 'categoryId' | 'account' | 'title' | 'note' | 'dayKey'
  >
>;

export interface AddRecurringBillInput {
  id?: string;
  title: string;
  type: TransactionType;
  amount: number;
  categoryId: FinanceCategoryId;
  account: FinanceAccount;
  dueDayOfMonth: number;
}

export interface FinanceTransactionResult {
  ok: boolean;
  state: FinanceState;
  transaction?: FinanceTransaction;
  error?: string;
}

export interface RecurringBillResult {
  ok: boolean;
  state: FinanceState;
  bill?: RecurringBill;
  error?: string;
}

export interface CategoryBreakdownItem {
  categoryId: FinanceCategoryId;
  label: string;
  colorHex: string;
  spent: number;
  pctOfExpense: number;
  budget: number | null;
  budgetPct: number | null;
}

export interface BudgetStatus {
  budget: number;
  spent: number;
  remaining: number;
  pct: number;
  isOver: boolean;
}

export interface MonthFinanceSummary {
  yearMonth: string;
  income: number;
  expense: number;
  net: number;
  savingsRate: number | null;
  allTimeBalance: number;
  txCount: number;
  categoryBreakdown: CategoryBreakdownItem[];
  budgetStatus: BudgetStatus | null;
  accountBalances: Record<FinanceAccount, number>;
}

let financeIdCounter = 0;
function makeFinanceId(prefix: string): string {
  financeIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${financeIdCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function toCents(n: number): number {
  return Math.round((n + Math.sign(n) * 1e-9) * 100);
}

function formatFinanceMoney(symbol: string, amount: number): string {
  const abs = Math.abs(roundMoney(amount));
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  const sep = symbol.length > 1 ? ' ' : '';
  return `${symbol}${sep}${formatted}`;
}

export function createEmptyFinanceState(currencySymbol = '₹'): FinanceState {
  return {
    currencySymbol: currencySymbol.trim() || '₹',
    monthlyBudget: null,
    categoryBudgets: {},
    transactions: [],
    recurringBills: [],
    debts: [],
    savingsGoals: [],
  };
}

export function addFinanceTransaction(
  state: FinanceState,
  input: AddFinanceTransactionInput,
  nowIso = new Date().toISOString(),
): FinanceTransactionResult {
  const amount = roundMoney(input.amount);
  if (!Number.isFinite(input.amount) || amount <= 0) {
    return {
      ok: false,
      state,
      error: 'Amount must be greater than 0.',
    };
  }

  const category = FINANCE_CATEGORY_MAP[input.categoryId];
  const title = input.title.trim() || category?.label || 'Transaction';
  const trimmedNote = input.note?.trim();
  const dayKey = input.dayKey.trim();

  if (!dayKey) {
    return {
      ok: false,
      state,
      error: 'Date is required.',
    };
  }

  const transaction: FinanceTransaction = {
    id: input.id ?? makeFinanceId('tx'),
    type: input.type,
    amount,
    categoryId: input.categoryId,
    account: input.account,
    title,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    dayKey,
    createdAt: nowIso,
    ...(input.linkedDebtId ? { linkedDebtId: input.linkedDebtId } : {}),
    ...(input.linkedBillId ? { linkedBillId: input.linkedBillId } : {}),
  };

  return {
    ok: true,
    state: {
      ...state,
      transactions: [transaction, ...state.transactions],
    },
    transaction,
  };
}

export function updateFinanceTransaction(
  state: FinanceState,
  txId: string,
  patch: UpdateFinanceTransactionPatch,
): FinanceState {
  let changed = false;
  const transactions = state.transactions.map((tx) => {
    if (tx.id !== txId) return tx;
    changed = true;

    const nextAmount =
      patch.amount !== undefined &&
      Number.isFinite(patch.amount) &&
      roundMoney(patch.amount) > 0
        ? roundMoney(patch.amount)
        : tx.amount;

    const nextTitle =
      patch.title !== undefined ? patch.title.trim() || tx.title : tx.title;

    const nextNote =
      patch.note !== undefined ? patch.note.trim() || undefined : tx.note;

    const updated: FinanceTransaction = {
      ...tx,
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      amount: nextAmount,
      ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
      ...(patch.account !== undefined ? { account: patch.account } : {}),
      title: nextTitle,
      ...(patch.dayKey !== undefined && patch.dayKey.trim()
        ? { dayKey: patch.dayKey.trim() }
        : {}),
    };

    if (nextNote) {
      updated.note = nextNote;
    } else {
      delete updated.note;
    }

    return updated;
  });

  if (!changed) return state;
  return { ...state, transactions };
}

export function deleteFinanceTransaction(
  state: FinanceState,
  txId: string,
): FinanceState {
  const transactions = state.transactions.filter((tx) => tx.id !== txId);
  if (transactions.length === state.transactions.length) return state;
  return { ...state, transactions };
}

export function setMonthlyBudget(
  state: FinanceState,
  amount: number | null,
): FinanceState {
  if (amount === null || !Number.isFinite(amount) || roundMoney(amount) <= 0) {
    return { ...state, monthlyBudget: null };
  }
  return { ...state, monthlyBudget: roundMoney(amount) };
}

export function setCategoryBudget(
  state: FinanceState,
  categoryId: FinanceCategoryId,
  amount: number | null,
): FinanceState {
  const nextBudgets = { ...state.categoryBudgets };
  if (amount === null || !Number.isFinite(amount) || roundMoney(amount) <= 0) {
    delete nextBudgets[categoryId];
  } else {
    nextBudgets[categoryId] = roundMoney(amount);
  }
  return { ...state, categoryBudgets: nextBudgets };
}

export function setFinanceCurrency(
  state: FinanceState,
  symbol: string,
): FinanceState {
  const next = symbol.trim();
  if (!next) return state;
  return { ...state, currencySymbol: next };
}

export function addRecurringBill(
  state: FinanceState,
  input: AddRecurringBillInput,
  nowIso = new Date().toISOString(),
  todayDayKey?: string,
  autoLogIfDue = true,
): RecurringBillResult {
  const title = input.title.trim();
  if (!title) {
    return {
      ok: false,
      state,
      error: 'Bill title is required.',
    };
  }

  const amount = roundMoney(input.amount);
  if (!Number.isFinite(input.amount) || amount <= 0) {
    return {
      ok: false,
      state,
      error: 'Amount must be greater than 0.',
    };
  }

  const rawDue = Number.isFinite(input.dueDayOfMonth)
    ? Math.round(input.dueDayOfMonth)
    : 1;
  const dueDayOfMonth = Math.min(31, Math.max(1, rawDue));

  const bill: RecurringBill = {
    id: input.id ?? makeFinanceId('bill'),
    title,
    type: input.type,
    amount,
    categoryId: input.categoryId,
    account: input.account,
    dueDayOfMonth,
    lastLoggedMonth: null,
    createdAt: nowIso,
  };

  let nextState: FinanceState = {
    ...state,
    recurringBills: [...state.recurringBills, bill],
  };
  let nextBill: RecurringBill = bill;

  if (todayDayKey && autoLogIfDue !== false) {
    const currentYearMonth = todayDayKey.slice(0, 7);
    const todayDay = Number(todayDayKey.slice(8, 10));
    const clampedDayKey = clampDayForYearMonth(currentYearMonth, dueDayOfMonth, todayDayKey);
    const clampedDueDay = Number(clampedDayKey.slice(8, 10));
    if (
      currentYearMonth.length === 7 &&
      Number.isFinite(todayDay) &&
      todayDay >= 1 &&
      Number.isFinite(clampedDueDay) &&
      clampedDueDay <= todayDay
    ) {
      const logged = logRecurringBillForMonth(
        nextState,
        bill.id,
        currentYearMonth,
        todayDayKey,
        nowIso,
      );
      if (logged.ok) {
        nextState = logged.state;
        nextBill = nextState.recurringBills.find((b) => b.id === bill.id) ?? bill;
      }
    }
  }

  return {
    ok: true,
    state: nextState,
    bill: nextBill,
  };
}

export function deleteRecurringBill(
  state: FinanceState,
  billId: string,
): FinanceState {
  const recurringBills = state.recurringBills.filter((b) => b.id !== billId);
  if (recurringBills.length === state.recurringBills.length) return state;
  return { ...state, recurringBills };
}

function clampDayForYearMonth(yearMonth: string, dueDayOfMonth: number, fallbackDayKey: string): string {
  const parts = yearMonth.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return fallbackDayKey;
  }
  const maxDay = new Date(year, month, 0).getDate();
  const day = Math.min(maxDay, Math.max(1, Math.round(dueDayOfMonth)));
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function logRecurringBillForMonth(
  state: FinanceState,
  billId: string,
  yearMonth: string,
  todayDayKey: string,
  nowIso = new Date().toISOString(),
): FinanceTransactionResult {
  const bill = state.recurringBills.find((b) => b.id === billId);
  if (!bill) {
    return {
      ok: false,
      state,
      error: 'Recurring bill not found.',
    };
  }

  if (bill.lastLoggedMonth === yearMonth) {
    return {
      ok: false,
      state,
      error: `"${bill.title}" is already logged for ${formatYearMonth(yearMonth)}.`,
    };
  }

  const dayKey = clampDayForYearMonth(yearMonth, bill.dueDayOfMonth, todayDayKey);
  const added = addFinanceTransaction(
    state,
    {
      type: bill.type,
      amount: bill.amount,
      categoryId: bill.categoryId,
      account: bill.account,
      title: bill.title,
      note: `Recurring • ${formatYearMonth(yearMonth)}`,
      dayKey,
      linkedBillId: bill.id,
    },
    nowIso,
  );

  if (!added.ok) {
    return added;
  }

  return {
    ok: true,
    state: {
      ...added.state,
      recurringBills: added.state.recurringBills.map((b) =>
        b.id === billId ? { ...b, lastLoggedMonth: yearMonth } : b,
      ),
    },
    transaction: added.transaction,
  };
}

export function syncDueRecurringBills(
  state: FinanceState,
  todayDayKey: string,
  nowIso = new Date().toISOString(),
): { state: FinanceState; loggedCount: number } {
  const currentYearMonth = todayDayKey.slice(0, 7);
  const todayDay = Number(todayDayKey.slice(8, 10));
  if (currentYearMonth.length !== 7 || !Number.isFinite(todayDay) || todayDay < 1) {
    return { state, loggedCount: 0 };
  }

  let nextState = state;
  let loggedCount = 0;

  for (const bill of state.recurringBills) {
    if (bill.lastLoggedMonth === currentYearMonth) continue;
    const clampedDayKey = clampDayForYearMonth(currentYearMonth, bill.dueDayOfMonth, todayDayKey);
    const clampedDueDay = Number(clampedDayKey.slice(8, 10));
    if (!Number.isFinite(clampedDueDay) || clampedDueDay > todayDay) continue;

    const result = logRecurringBillForMonth(
      nextState,
      bill.id,
      currentYearMonth,
      todayDayKey,
      nowIso,
    );
    if (result.ok) {
      nextState = result.state;
      loggedCount += 1;
    }
  }

  return { state: nextState, loggedCount };
}

export function computeMonthFinanceSummary(
  state: FinanceState,
  yearMonth: string,
): MonthFinanceSummary {
  const accountCents: Record<FinanceAccount, number> = {
    cash: 0,
    bank: 0,
    card: 0,
  };

  let allTimeCents = 0;
  let incomeCents = 0;
  let expenseCents = 0;
  let txCount = 0;
  const spentByCategoryCents = new Map<FinanceCategoryId, number>();

  for (const tx of state.transactions) {
    const cents = toCents(tx.amount);
    if (cents <= 0) continue;
    const signed = tx.type === 'income' ? cents : -cents;

    allTimeCents += signed;
    if (tx.account === 'cash' || tx.account === 'bank' || tx.account === 'card') {
      accountCents[tx.account] += signed;
    }

    if (tx.dayKey.startsWith(yearMonth)) {
      txCount += 1;
      if (tx.type === 'income') {
        incomeCents += cents;
      } else {
        expenseCents += cents;
        spentByCategoryCents.set(
          tx.categoryId,
          (spentByCategoryCents.get(tx.categoryId) ?? 0) + cents,
        );
      }
    }
  }

  const income = roundMoney(incomeCents / 100);
  const expense = roundMoney(expenseCents / 100);
  const net = roundMoney((incomeCents - expenseCents) / 100);
  const allTimeBalance = roundMoney(allTimeCents / 100);

  const savingsRate =
    incomeCents > 0
      ? Math.min(100, Math.max(0, Math.round(((incomeCents - expenseCents) / incomeCents) * 100)))
      : null;

  const breakdownIds = new Set<FinanceCategoryId>();
  for (const id of spentByCategoryCents.keys()) {
    breakdownIds.add(id);
  }
  for (const [id, budget] of Object.entries(state.categoryBudgets) as Array<
    [FinanceCategoryId, number | undefined]
  >) {
    if (budget !== undefined && budget > 0) {
      breakdownIds.add(id);
    }
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(breakdownIds)
    .map((categoryId) => {
      const meta = FINANCE_CATEGORY_MAP[categoryId];
      const spent = roundMoney((spentByCategoryCents.get(categoryId) ?? 0) / 100);
      const rawBudget = state.categoryBudgets[categoryId];
      const budget =
        rawBudget !== undefined && Number.isFinite(rawBudget) && rawBudget > 0
          ? roundMoney(rawBudget)
          : null;
      const pctOfExpense =
        expenseCents > 0 ? Math.round(((spentByCategoryCents.get(categoryId) ?? 0) / expenseCents) * 100) : 0;
      const budgetPct =
        budget !== null && budget > 0 ? Math.round((spent / budget) * 100) : null;

      return {
        categoryId,
        label: meta?.label ?? categoryId,
        colorHex: meta?.colorHex ?? '#CFA280',
        spent,
        pctOfExpense,
        budget,
        budgetPct,
      };
    })
    .sort((a, b) => b.spent - a.spent || a.label.localeCompare(b.label));

  const budgetStatus: BudgetStatus | null =
    state.monthlyBudget !== null &&
    Number.isFinite(state.monthlyBudget) &&
    state.monthlyBudget > 0
      ? {
          budget: roundMoney(state.monthlyBudget),
          spent: expense,
          remaining: roundMoney(state.monthlyBudget - expense),
          pct: Math.round((expense / state.monthlyBudget) * 100),
          isOver: expenseCents > toCents(state.monthlyBudget),
        }
      : null;

  return {
    yearMonth,
    income,
    expense,
    net,
    savingsRate,
    allTimeBalance,
    txCount,
    categoryBreakdown,
    budgetStatus,
    accountBalances: {
      cash: roundMoney(accountCents.cash / 100),
      bank: roundMoney(accountCents.bank / 100),
      card: roundMoney(accountCents.card / 100),
    },
  };
}

export function formatMonthFinanceReport(
  state: FinanceState,
  yearMonth: string,
): string {
  const sym = state.currencySymbol;
  const summary = computeMonthFinanceSummary(state, yearMonth);
  const netSign = summary.net >= 0 ? '+' : '-';
  const lines: string[] = [];

  lines.push(`*Finance Report — ${formatYearMonth(yearMonth)}*`);
  lines.push(`Income: ${formatFinanceMoney(sym, summary.income)}`);
  lines.push(`Expense: ${formatFinanceMoney(sym, summary.expense)}`);
  lines.push(`Net: ${netSign}${formatFinanceMoney(sym, summary.net)}`);
  if (summary.savingsRate !== null) {
    lines.push(`Savings Rate: ${summary.savingsRate}%`);
  }

  if (summary.budgetStatus) {
    const b = summary.budgetStatus;
    const statusText = b.isOver
      ? `Over by ${formatFinanceMoney(sym, b.spent - b.budget)}`
      : `${formatFinanceMoney(sym, b.remaining)} left`;
    lines.push(
      `Budget: ${formatFinanceMoney(sym, b.spent)} / ${formatFinanceMoney(sym, b.budget)} (${b.pct}% — ${statusText})`,
    );
  }

  const spentCategories = summary.categoryBreakdown.filter((c) => c.spent > 0);
  if (spentCategories.length > 0) {
    lines.push('');
    lines.push('Top Expenses:');
    for (const item of spentCategories.slice(0, 6)) {
      lines.push(
        `• ${item.label}: ${formatFinanceMoney(sym, item.spent)} (${item.pctOfExpense}%)`,
      );
    }
  }

  lines.push('');
  lines.push(`Balance Across Accounts: ${formatFinanceMoney(sym, summary.allTimeBalance)}`);
  for (const acct of FINANCE_ACCOUNTS) {
    const bal = summary.accountBalances[acct.id];
    const sign = bal < 0 ? '-' : '';
    lines.push(`• ${acct.label}: ${sign}${formatFinanceMoney(sym, bal)}`);
  }

  return lines.join('\n');
}

// --- Personal IOU / Debts ("Who owes me" & "Who I owe") ---

export function addDebtRecord(
  state: FinanceState,
  input: AddDebtInput,
  nowIso = new Date().toISOString(),
): DebtActionResult {
  const personName = input.personName.trim();
  if (!personName) {
    return {
      ok: false,
      state,
      error: 'Person name is required.',
    };
  }

  const amount = roundMoney(input.amount);
  if (!Number.isFinite(input.amount) || amount <= 0) {
    return {
      ok: false,
      state,
      error: 'Amount must be greater than 0.',
    };
  }

  const dayKey = input.dayKey.trim();
  if (!dayKey) {
    return {
      ok: false,
      state,
      error: 'Date is required.',
    };
  }

  const dueDayKey = input.dueDayKey?.trim() || null;
  const trimmedNote = input.note?.trim();
  const reason = input.reason?.trim() ?? '';
  const syncToFinance = input.syncToFinance !== false;
  const account: FinanceAccount = input.account ?? 'bank';

  const debt: DebtRecord = {
    id: input.id ?? makeFinanceId('debt'),
    direction: input.direction,
    personName,
    amount,
    paidAmount: 0,
    reason,
    dayKey,
    dueDayKey,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    settled: false,
    createdAt: nowIso,
    settledAt: null,
    syncToFinance,
  };

  let nextState: FinanceState = {
    ...state,
    debts: [debt, ...(state.debts ?? [])],
  };

  if (syncToFinance) {
    const suffix = reason ? ` • ${reason}` : '';
    const txResult = addFinanceTransaction(
      nextState,
      input.direction === 'owed_to_me'
        ? {
            type: 'expense',
            amount,
            categoryId: 'expense_other',
            account,
            title: `Lent to ${personName}${suffix}`,
            dayKey,
            linkedDebtId: debt.id,
          }
        : {
            type: 'income',
            amount,
            categoryId: 'income_other',
            account,
            title: `Borrowed from ${personName}${suffix}`,
            dayKey,
            linkedDebtId: debt.id,
          },
      nowIso,
    );
    if (txResult.ok) {
      nextState = txResult.state;
    }
  }

  return {
    ok: true,
    state: nextState,
    debt,
  };
}

export function recordDebtPayment(
  state: FinanceState,
  debtId: string,
  paymentAmount: number,
  nowIso = new Date().toISOString(),
  options?: DebtPaymentOptions,
): DebtActionResult {
  const paymentCents = toCents(paymentAmount);
  if (!Number.isFinite(paymentAmount) || paymentCents <= 0) {
    return {
      ok: false,
      state,
      error: 'Payment amount must be greater than 0.',
    };
  }

  const currentDebts = state.debts ?? [];
  const target = currentDebts.find((d) => d.id === debtId);
  if (!target) {
    return {
      ok: false,
      state,
      error: 'Debt record not found.',
    };
  }

  const totalCents = Math.max(0, toCents(target.amount));
  const prevPaidCents = Math.max(0, toCents(target.paidAmount));
  const nextPaidCents = Math.min(totalCents, prevPaidCents + paymentCents);
  const appliedCents = Math.max(0, nextPaidCents - prevPaidCents);
  const remainingCents = Math.max(0, totalCents - nextPaidCents);
  const remaining = roundMoney(remainingCents / 100);
  const isSettled = remaining <= 0.005;

  const updatedDebt: DebtRecord = {
    ...target,
    paidAmount: isSettled ? roundMoney(totalCents / 100) : roundMoney(nextPaidCents / 100),
    settled: isSettled,
    settledAt: isSettled ? nowIso : null,
  };

  let nextState: FinanceState = {
    ...state,
    debts: currentDebts.map((d) => (d.id === debtId ? updatedDebt : d)),
  };

  const applied = roundMoney(appliedCents / 100);
  if (applied > 0 && target.syncToFinance !== false) {
    const account: FinanceAccount = options?.account ?? 'bank';
    const dayKey = options?.dayKey?.trim() || nowIso.slice(0, 10) || target.dayKey;
    const suffix = target.reason ? ` • ${target.reason}` : '';

    const txResult = addFinanceTransaction(
      nextState,
      target.direction === 'i_owe'
        ? {
            type: 'expense',
            amount: applied,
            categoryId: 'expense_other',
            account,
            title: `Repaid ${target.personName}${suffix}`,
            dayKey,
            linkedDebtId: target.id,
          }
        : {
            type: 'income',
            amount: applied,
            categoryId: 'income_other',
            account,
            title: `${target.personName} repaid you${suffix}`,
            dayKey,
            linkedDebtId: target.id,
          },
      nowIso,
    );
    if (txResult.ok) {
      nextState = txResult.state;
    }
  }

  return {
    ok: true,
    state: nextState,
    debt: updatedDebt,
  };
}

export function settleDebtFull(
  state: FinanceState,
  debtId: string,
  nowIso = new Date().toISOString(),
  options?: DebtPaymentOptions,
): FinanceState {
  const currentDebts = state.debts ?? [];
  const target = currentDebts.find((d) => d.id === debtId);
  if (!target) return state;

  const roundedAmount = roundMoney(target.amount);
  const totalCents = Math.max(0, toCents(roundedAmount));
  const prevPaidCents = Math.max(0, toCents(target.paidAmount));
  const remainingCents = Math.max(0, totalCents - prevPaidCents);

  if (target.settled && remainingCents === 0) {
    return state;
  }

  if (remainingCents > 0) {
    const paid = recordDebtPayment(
      state,
      debtId,
      roundMoney(remainingCents / 100),
      nowIso,
      options,
    );
    if (!paid.ok) return state;
    if (target.settledAt && paid.debt && paid.debt.settledAt !== target.settledAt) {
      return {
        ...paid.state,
        debts: paid.state.debts.map((d) =>
          d.id === debtId ? { ...d, settledAt: target.settledAt } : d,
        ),
      };
    }
    return paid.state;
  }

  return {
    ...state,
    debts: currentDebts.map((d) =>
      d.id === debtId
        ? {
            ...d,
            paidAmount: roundedAmount,
            settled: true,
            settledAt: d.settledAt ?? nowIso,
          }
        : d,
    ),
  };
}

export function reopenDebt(state: FinanceState, debtId: string): FinanceState {
  const currentDebts = state.debts ?? [];
  let changed = false;

  const debts = currentDebts.map((d) => {
    if (d.id !== debtId) return d;
    const isPaidInFull = toCents(d.paidAmount) >= toCents(d.amount);
    if (!d.settled && d.settledAt == null && !isPaidInFull) {
      return d;
    }
    changed = true;
    return {
      ...d,
      paidAmount: isPaidInFull ? 0 : d.paidAmount,
      settled: false,
      settledAt: null,
    };
  });

  if (!changed) return state;
  return { ...state, debts };
}

export function deleteDebtRecord(state: FinanceState, debtId: string): FinanceState {
  const currentDebts = state.debts ?? [];
  const debts = currentDebts.filter((d) => d.id !== debtId);
  const transactions = state.transactions.filter((tx) => tx.linkedDebtId !== debtId);
  if (
    debts.length === currentDebts.length &&
    transactions.length === state.transactions.length
  ) {
    return state;
  }
  return { ...state, debts, transactions };
}

function compareOpenDebts(a: DebtRecord, b: DebtRecord): number {
  const aDue = a.dueDayKey?.trim() || null;
  const bDue = b.dueDayKey?.trim() || null;
  if (aDue && bDue && aDue !== bDue) return aDue.localeCompare(bDue);
  if (aDue && !bDue) return -1;
  if (!aDue && bDue) return 1;

  if (a.dayKey !== b.dayKey) return b.dayKey.localeCompare(a.dayKey);
  return b.createdAt.localeCompare(a.createdAt);
}

export function computeDebtSummary(debts: readonly DebtRecord[]): DebtSummary {
  let totalOwedToMeCents = 0;
  let totalIOweCents = 0;

  const openOwedToMe: DebtRecord[] = [];
  const openIOwe: DebtRecord[] = [];
  const settledDebts: DebtRecord[] = [];

  const personMap = new Map<
    string,
    {
      personKey: string;
      personName: string;
      owedToMeCents: number;
      iOweCents: number;
      openCount: number;
    }
  >();

  for (const debt of debts) {
    if (debt.settled) {
      settledDebts.push(debt);
      continue;
    }

    const remainingCents = Math.max(0, toCents(debt.amount) - toCents(debt.paidAmount));
    const displayName = debt.personName.trim();
    const personKey = displayName.toLowerCase();

    let person = personMap.get(personKey);
    if (!person) {
      person = {
        personKey,
        personName: displayName,
        owedToMeCents: 0,
        iOweCents: 0,
        openCount: 0,
      };
      personMap.set(personKey, person);
    }
    person.openCount += 1;

    if (debt.direction === 'owed_to_me') {
      totalOwedToMeCents += remainingCents;
      person.owedToMeCents += remainingCents;
      openOwedToMe.push(debt);
    } else {
      totalIOweCents += remainingCents;
      person.iOweCents += remainingCents;
      openIOwe.push(debt);
    }
  }

  openOwedToMe.sort(compareOpenDebts);
  openIOwe.sort(compareOpenDebts);
  settledDebts.sort((a, b) =>
    (b.settledAt ?? b.createdAt).localeCompare(a.settledAt ?? a.createdAt),
  );

  const byPerson: PersonDebtSummary[] = Array.from(personMap.values())
    .map((p) => ({
      personKey: p.personKey,
      personName: p.personName,
      owedToMe: roundMoney(p.owedToMeCents / 100),
      iOwe: roundMoney(p.iOweCents / 100),
      net: roundMoney((p.owedToMeCents - p.iOweCents) / 100),
      openCount: p.openCount,
    }))
    .sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.personName.localeCompare(b.personName));

  return {
    totalOwedToMe: roundMoney(totalOwedToMeCents / 100),
    totalIOwe: roundMoney(totalIOweCents / 100),
    netDebt: roundMoney((totalOwedToMeCents - totalIOweCents) / 100),
    openOwedToMe,
    openIOwe,
    settledDebts,
    byPerson,
  };
}

// --- Dedicated Savings Goals (strictly separate from transactions/budgets) ---

export function addSavingsGoal(
  state: FinanceState,
  input: AddSavingsGoalInput,
  nowIso = new Date().toISOString(),
): SavingsActionResult {
  const name = input.name.trim();
  if (!name) {
    return {
      ok: false,
      state,
      error: 'Goal name is required.',
    };
  }

  let initialAmount = 0;
  if (input.initialAmount !== undefined) {
    if (!Number.isFinite(input.initialAmount) || roundMoney(input.initialAmount) < 0) {
      return {
        ok: false,
        state,
        error: 'Initial amount cannot be negative.',
      };
    }
    initialAmount = roundMoney(input.initialAmount);
  }

  const targetAmount =
    input.targetAmount !== undefined &&
    input.targetAmount !== null &&
    Number.isFinite(input.targetAmount) &&
    roundMoney(input.targetAmount) > 0
      ? roundMoney(input.targetAmount)
      : null;

  const colorHex = input.colorHex?.trim() || SAVINGS_GOAL_COLORS[0];
  const trimmedNote = input.note?.trim();
  const dayKey = input.dayKey?.trim() || nowIso.slice(0, 10);

  const deposits: SavingsDeposit[] =
    initialAmount > 0
      ? [
          {
            id: makeFinanceId('sdep'),
            amount: initialAmount,
            kind: 'deposit',
            dayKey,
            note: 'Initial savings',
            createdAt: nowIso,
          },
        ]
      : [];

  const goal: SavingsGoal = {
    id: input.id ?? makeFinanceId('sav'),
    name,
    targetAmount,
    currentAmount: initialAmount,
    colorHex,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    deposits,
    createdAt: nowIso,
  };

  return {
    ok: true,
    state: {
      ...state,
      savingsGoals: [goal, ...(state.savingsGoals ?? [])],
    },
    goal,
  };
}

export function updateSavingsGoal(
  state: FinanceState,
  goalId: string,
  patch: UpdateSavingsGoalPatch,
): FinanceState {
  const currentGoals = state.savingsGoals ?? [];
  let changed = false;

  const savingsGoals = currentGoals.map((goal) => {
    if (goal.id !== goalId) return goal;
    changed = true;

    const nextName =
      patch.name !== undefined ? patch.name.trim() || goal.name : goal.name;

    const nextTarget =
      patch.targetAmount !== undefined
        ? patch.targetAmount !== null &&
          Number.isFinite(patch.targetAmount) &&
          roundMoney(patch.targetAmount) > 0
          ? roundMoney(patch.targetAmount)
          : null
        : goal.targetAmount;

    const nextColor =
      patch.colorHex !== undefined
        ? patch.colorHex.trim() || goal.colorHex
        : goal.colorHex;

    const nextNote =
      patch.note !== undefined ? patch.note.trim() || undefined : goal.note;

    const updated: SavingsGoal = {
      ...goal,
      name: nextName,
      targetAmount: nextTarget,
      colorHex: nextColor,
    };

    if (nextNote) {
      updated.note = nextNote;
    } else {
      delete updated.note;
    }

    return updated;
  });

  if (!changed) return state;
  return { ...state, savingsGoals };
}

export function deleteSavingsGoal(
  state: FinanceState,
  goalId: string,
): FinanceState {
  const currentGoals = state.savingsGoals ?? [];
  const savingsGoals = currentGoals.filter((g) => g.id !== goalId);
  if (savingsGoals.length === currentGoals.length) return state;
  return { ...state, savingsGoals };
}

export function recordSavingsMove(
  state: FinanceState,
  goalId: string,
  kind: SavingsMoveKind,
  amount: number,
  dayKey: string,
  note?: string,
  nowIso = new Date().toISOString(),
): SavingsActionResult {
  const moveCents = toCents(amount);
  if (!Number.isFinite(amount) || moveCents <= 0) {
    return {
      ok: false,
      state,
      error: 'Amount must be greater than 0.',
    };
  }

  const trimmedDayKey = dayKey.trim();
  if (!trimmedDayKey) {
    return {
      ok: false,
      state,
      error: 'Date is required.',
    };
  }

  const currentGoals = state.savingsGoals ?? [];
  const target = currentGoals.find((g) => g.id === goalId);
  if (!target) {
    return {
      ok: false,
      state,
      error: 'Savings goal not found.',
    };
  }

  const currentCents = Math.max(0, toCents(target.currentAmount));
  if (kind === 'withdraw' && moveCents > currentCents) {
    return {
      ok: false,
      state,
      error: 'Cannot withdraw more than saved balance.',
    };
  }

  const nextCents =
    kind === 'deposit' ? currentCents + moveCents : currentCents - moveCents;
  const trimmedNote = note?.trim();

  const move: SavingsDeposit = {
    id: makeFinanceId('sdep'),
    amount: roundMoney(moveCents / 100),
    kind,
    dayKey: trimmedDayKey,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    createdAt: nowIso,
  };

  const updatedGoal: SavingsGoal = {
    ...target,
    currentAmount: roundMoney(nextCents / 100),
    deposits: [move, ...(target.deposits ?? [])],
  };

  return {
    ok: true,
    state: {
      ...state,
      savingsGoals: currentGoals.map((g) => (g.id === goalId ? updatedGoal : g)),
    },
    goal: updatedGoal,
  };
}

export function computeSavingsSummary(
  goals: readonly SavingsGoal[],
  yearMonth: string,
): SavingsSummary {
  let totalSavedCents = 0;
  let totalTargetCents = 0;
  let depositedThisMonthCents = 0;
  let withdrawnThisMonthCents = 0;

  for (const goal of goals) {
    totalSavedCents += Math.max(0, toCents(goal.currentAmount));
    if (
      goal.targetAmount !== null &&
      Number.isFinite(goal.targetAmount) &&
      goal.targetAmount > 0
    ) {
      totalTargetCents += toCents(goal.targetAmount);
    }

    for (const move of goal.deposits ?? []) {
      if (!move.dayKey.startsWith(yearMonth)) continue;
      const moveCents = Math.max(0, toCents(move.amount));
      if (move.kind === 'deposit') {
        depositedThisMonthCents += moveCents;
      } else {
        withdrawnThisMonthCents += moveCents;
      }
    }
  }

  const overallPct =
    totalTargetCents > 0
      ? Math.min(100, Math.max(0, Math.round((totalSavedCents / totalTargetCents) * 100)))
      : null;

  return {
    totalSaved: roundMoney(totalSavedCents / 100),
    totalTarget: roundMoney(totalTargetCents / 100),
    overallPct,
    depositedThisMonth: roundMoney(depositedThisMonthCents / 100),
    withdrawnThisMonth: roundMoney(withdrawnThisMonthCents / 100),
    netThisMonth: roundMoney((depositedThisMonthCents - withdrawnThisMonthCents) / 100),
    goalCount: goals.length,
  };
}
