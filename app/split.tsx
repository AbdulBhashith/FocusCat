import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bed,
  BookOpen,
  Briefcase,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  Gift,
  HandCoins,
  HeartPulse,
  Home,
  Landmark,
  Pencil,
  PieChart,
  PiggyBank,
  Plane,
  Plus,
  Receipt,
  Repeat,
  RotateCcw,
  Search,
  Share2,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Utensils,
  Wallet,
  X,
  Zap,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassBackdrop } from '@/components/ui/GlassBackdrop';
import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import { formatYearMonth, shiftYearMonth } from '@/domain/deen';
import {
  FINANCE_ACCOUNTS,
  FINANCE_CATEGORIES,
  FINANCE_CATEGORY_MAP,
  SAVINGS_GOAL_COLORS,
  SAVINGS_STARTER_GOALS,
  computeDebtSummary,
  computeMonthFinanceSummary,
  computeSavingsSummary,
  formatMonthFinanceReport,
  type DebtDirection,
  type DebtRecord,
  type FinanceAccount,
  type FinanceCategoryId,
  type FinanceTransaction,
  type RecurringBill,
  type SavingsGoal,
  type SavingsMoveKind,
  type TransactionType,
} from '@/domain/finance';
import { shiftDayKey } from '@/domain/notes';
import {
  SPLIT_CURRENCIES,
  computeTripBalances,
  formatTripShareSummary,
  roundMoney,
  type ExpenseCategory,
  type ExpenseShare,
  type SplitTrip,
} from '@/domain/split';
import { useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type ScreenMode = 'finance' | 'split';
type FinanceTab = 'transactions' | 'savings' | 'debts' | 'plan';
type PlanSubTab = 'categories' | 'budgets' | 'bills';
type FinanceTabParam = FinanceTab | PlanSubTab;
type DebtFilter = 'open' | 'owed_to_me' | 'i_owe' | 'settled';
type TxFilter = 'all' | 'income' | 'expense';
type SubTab = 'expenses' | 'balances' | 'members';

const PERSON_AVATAR_COLORS: readonly string[] = [
  '#E89B7C',
  '#8CB89A',
  '#8AB4D8',
  '#B69ED6',
  '#E4B865',
  '#E29EB2',
  '#7FC1B8',
  '#CFA280',
];

function getPersonAvatarColor(name: string): string {
  const clean = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return PERSON_AVATAR_COLORS[hash % PERSON_AVATAR_COLORS.length] ?? '#E89B7C';
}

function getDebtRemaining(debt: DebtRecord): number {
  if (debt.settled) return 0;
  return Math.max(0, roundMoney(debt.amount - debt.paidAmount));
}

function isPlanSubTab(value: string | undefined): value is PlanSubTab {
  return value === 'categories' || value === 'budgets' || value === 'bills';
}

function isFinanceTabParam(value: string | undefined): value is FinanceTabParam {
  return (
    value === 'transactions' ||
    value === 'savings' ||
    value === 'debts' ||
    value === 'plan' ||
    isPlanSubTab(value)
  );
}

const CATEGORY_OPTIONS: readonly {
  id: ExpenseCategory;
  label: string;
}[] = [
  { id: 'food', label: 'Food' },
  { id: 'stay', label: 'Stay' },
  { id: 'travel', label: 'Travel' },
  { id: 'shopping', label: 'Shop' },
  { id: 'activity', label: 'Fun' },
  { id: 'other', label: 'Other' },
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const EXPENSE_CATEGORIES = FINANCE_CATEGORIES.filter((c) => c.type === 'expense');
const INCOME_CATEGORIES = FINANCE_CATEGORIES.filter((c) => c.type === 'income');

function withCommas(numStr: string): string {
  const [whole, dec] = numStr.split('.');
  const formattedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec !== undefined ? `${formattedWhole}.${dec}` : formattedWhole;
}

function formatMoney(symbol: string, amount: number): string {
  const abs = Math.abs(roundMoney(amount));
  const raw = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  const sep = symbol.length > 1 ? ' ' : '';
  return `${symbol}${sep}${withCommas(raw)}`;
}

function formatSignedMoney(symbol: string, amount: number): string {
  const rounded = roundMoney(amount);
  if (Math.abs(rounded) < 0.005) return formatMoney(symbol, 0);
  return `${rounded > 0 ? '+' : '-'}${formatMoney(symbol, Math.abs(rounded))}`;
}

function formatShortMonthFromYM(yearMonth: string): string {
  const parts = yearMonth.split('-').map(Number);
  const m = parts[1];
  if (!Number.isFinite(m) || m < 1 || m > 12) return yearMonth;
  return SHORT_MONTHS[m - 1] ?? yearMonth;
}

function formatDayLabel(dayKey: string, todayDayKey: string): string {
  if (dayKey === todayDayKey) return 'Today';
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dayKey;
  const [y, m, d] = parts;
  const todayParts = todayDayKey.split('-').map(Number);
  if (todayParts.length === 3) {
    const dt = new Date(y, m - 1, d);
    const tDt = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);
    const diffDays = Math.round((tDt.getTime() - dt.getTime()) / 86_400_000);
    if (diffDays === 1) return 'Yesterday';
  }
  const monthLabel = SHORT_MONTHS[m - 1] ?? String(m);
  return `${monthLabel} ${d}`;
}

function isValidDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return false;
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  const head = cleaned.slice(0, dotIdx + 1);
  const tail = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  return `${head}${tail}`;
}

function parseAmountInput(raw: string): number {
  const num = Number.parseFloat(raw);
  return Number.isFinite(num) ? num : 0;
}

function getAccountLabel(account: FinanceAccount): string {
  return FINANCE_ACCOUNTS.find((a) => a.id === account)?.label ?? account;
}

function CategoryIcon({
  category,
  size = 18,
  color,
}: {
  category: ExpenseCategory;
  size?: number;
  color: string;
}) {
  switch (category) {
    case 'food':
      return <Utensils size={size} color={color} strokeWidth={2.2} />;
    case 'stay':
      return <Bed size={size} color={color} strokeWidth={2.2} />;
    case 'travel':
      return <Car size={size} color={color} strokeWidth={2.2} />;
    case 'shopping':
      return <ShoppingBag size={size} color={color} strokeWidth={2.2} />;
    case 'activity':
      return <Ticket size={size} color={color} strokeWidth={2.2} />;
    default:
      return <Receipt size={size} color={color} strokeWidth={2.2} />;
  }
}

function FinanceCategoryIcon({
  categoryId,
  size = 18,
  color,
}: {
  categoryId: FinanceCategoryId;
  size?: number;
  color: string;
}) {
  switch (categoryId) {
    case 'salary':
      return <Briefcase size={size} color={color} strokeWidth={2.2} />;
    case 'freelance':
      return <Sparkles size={size} color={color} strokeWidth={2.2} />;
    case 'gift':
      return <Gift size={size} color={color} strokeWidth={2.2} />;
    case 'bonus':
      return <TrendingUp size={size} color={color} strokeWidth={2.2} />;
    case 'refund':
      return <RotateCcw size={size} color={color} strokeWidth={2.2} />;
    case 'income_other':
      return <ArrowDownLeft size={size} color={color} strokeWidth={2.2} />;
    case 'food':
      return <Utensils size={size} color={color} strokeWidth={2.2} />;
    case 'groceries':
      return <ShoppingCart size={size} color={color} strokeWidth={2.2} />;
    case 'rent':
      return <Home size={size} color={color} strokeWidth={2.2} />;
    case 'bills':
      return <Zap size={size} color={color} strokeWidth={2.2} />;
    case 'loan':
      return <Landmark size={size} color={color} strokeWidth={2.2} />;
    case 'transport':
      return <Car size={size} color={color} strokeWidth={2.2} />;
    case 'shopping':
      return <ShoppingBag size={size} color={color} strokeWidth={2.2} />;
    case 'health':
      return <HeartPulse size={size} color={color} strokeWidth={2.2} />;
    case 'entertainment':
      return <Ticket size={size} color={color} strokeWidth={2.2} />;
    case 'education':
      return <BookOpen size={size} color={color} strokeWidth={2.2} />;
    case 'travel':
      return <Plane size={size} color={color} strokeWidth={2.2} />;
    case 'expense_other':
    default:
      return <Receipt size={size} color={color} strokeWidth={2.2} />;
  }
}

function FinanceAccountIcon({
  account,
  size = 16,
  color,
}: {
  account: FinanceAccount;
  size?: number;
  color: string;
}) {
  switch (account) {
    case 'cash':
      return <Banknote size={size} color={color} strokeWidth={2.2} />;
    case 'bank':
      return <Landmark size={size} color={color} strokeWidth={2.2} />;
    case 'card':
      return <CreditCard size={size} color={color} strokeWidth={2.2} />;
  }
}

function budgetColorForPct(
  pct: number,
  colors: { sage: string; sageDark: string; honey: string; honeyDark: string; blush: string; blushDark: string; danger: string; dangerDark: string },
  isNight: boolean,
): { bar: string; ink: string; softKey: 'sage' | 'honey' | 'danger' } {
  if (pct >= 100) {
    return {
      bar: colors.danger,
      ink: isNight ? colors.danger : colors.dangerDark,
      softKey: 'danger',
    };
  }
  if (pct >= 80) {
    return {
      bar: colors.honey,
      ink: isNight ? colors.honey : colors.honeyDark,
      softKey: 'honey',
    };
  }
  return {
    bar: colors.sage,
    ink: isNight ? colors.sage : colors.sageDark,
    softKey: 'sage',
  };
}

export default function FinanceAndSplitScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; financeTab?: string }>();
  const { colors, isNight } = useTheme();
  const {
    trips,
    todayDayKey,
    createTrip,
    deleteTrip,
    addTripMember,
    removeTripMember,
    addTripExpense,
    deleteTripExpense,
    recordTripSettlement,
    finance,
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
  } = useLife();

  // Top mode switcher: Finance (default) | Split
  const [mode, setMode] = useState<ScreenMode>(() =>
    params.tab === 'split' ? 'split' : 'finance',
  );

  useEffect(() => {
    if (params.tab === 'split') setMode('split');
    else if (params.tab === 'finance' || isFinanceTabParam(params.financeTab)) {
      setMode('finance');
    }
  }, [params.tab, params.financeTab]);

  // Shared Feedback Banner
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showToast = (kind: 'success' | 'error', message: string) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedbackBanner({ kind, message });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackBanner(null);
    }, 3400);
  };

  // High-contrast ink helpers for Day/Night semantic chips
  const sageInk = isNight ? colors.sage : colors.sageDark;
  const blushInk = isNight ? colors.blush : colors.blushDark;
  const peachInk = isNight ? colors.peach : colors.peachDark;
  const skyInk = isNight ? colors.sky : colors.skyDark;
  const honeyInk = isNight ? colors.honey : colors.honeyDark;
  const dangerInk = isNight ? colors.danger : colors.dangerDark;

  // =========================================================================
  // PERSONAL FINANCE STATE & HANDLERS
  // =========================================================================
  const [activeMonth, setActiveMonth] = useState<string>(() => todayDayKey.slice(0, 7));
  const [financeTab, setFinanceTab] = useState<FinanceTab>(() => {
    if (isPlanSubTab(params.financeTab) || params.financeTab === 'plan') return 'plan';
    if (
      params.financeTab === 'transactions' ||
      params.financeTab === 'savings' ||
      params.financeTab === 'debts'
    ) {
      return params.financeTab;
    }
    return 'transactions';
  });
  const [planSubTab, setPlanSubTab] = useState<PlanSubTab>(() =>
    isPlanSubTab(params.financeTab) ? params.financeTab : 'categories',
  );
  const [debtFilter, setDebtFilter] = useState<DebtFilter>('open');
  const [txSearch, setTxSearch] = useState('');
  const [showTxSearch, setShowTxSearch] = useState(false);
  const [txFilter, setTxFilter] = useState<TxFilter>('all');

  useEffect(() => {
    if (!isFinanceTabParam(params.financeTab)) return;
    if (isPlanSubTab(params.financeTab)) {
      setFinanceTab('plan');
      setPlanSubTab(params.financeTab);
    } else {
      setFinanceTab(params.financeTab);
    }
  }, [params.financeTab]);

  // Add IOU modal state
  const [showDebtModal, setShowDebtModal] = useState(false);
  const [debtDirection, setDebtDirection] = useState<DebtDirection>('owed_to_me');
  const [debtPersonName, setDebtPersonName] = useState('');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtReason, setDebtReason] = useState('');
  const [debtDate, setDebtDate] = useState(todayDayKey);
  const [debtDueDate, setDebtDueDate] = useState('');
  const [debtNote, setDebtNote] = useState('');
  const [debtSyncToFinance, setDebtSyncToFinance] = useState(true);
  const [debtAccount, setDebtAccount] = useState<FinanceAccount>('bank');
  const [debtError, setDebtError] = useState<string | null>(null);
  const debtAmountInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Record Payment modal state
  const [paymentDebtTarget, setPaymentDebtTarget] = useState<DebtRecord | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentAccount, setPaymentAccount] = useState<FinanceAccount>('bank');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const paymentInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Inline overall budget editor (in Budgets tab)
  const [inlineBudgetInput, setInlineBudgetInput] = useState<string>(() =>
    finance.monthlyBudget ? String(finance.monthlyBudget) : '',
  );
  useEffect(() => {
    setInlineBudgetInput(finance.monthlyBudget ? String(finance.monthlyBudget) : '');
  }, [finance.monthlyBudget]);

  // Currency picker modal
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);

  // Add / Edit Transaction Modal
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txTitle, setTxTitle] = useState('');
  const [txCategoryId, setTxCategoryId] = useState<FinanceCategoryId>('food');
  const [txAccount, setTxAccount] = useState<FinanceAccount>('bank');
  const [txDate, setTxDate] = useState(todayDayKey);
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState<string | null>(null);

  // Budget Editor Modal (for Overall or Category)
  const [budgetModalTarget, setBudgetModalTarget] = useState<
    | { kind: 'overall' }
    | { kind: 'category'; categoryId: FinanceCategoryId; label: string; colorHex: string }
    | null
  >(null);
  const [budgetModalValue, setBudgetModalValue] = useState('');
  const [budgetModalError, setBudgetModalError] = useState<string | null>(null);
  const budgetInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Add Recurring Bill Modal
  const [showBillModal, setShowBillModal] = useState(false);
  const [billTitle, setBillTitle] = useState('');
  const [billType, setBillType] = useState<TransactionType>('expense');
  const [billAmount, setBillAmount] = useState('');
  const [billCategoryId, setBillCategoryId] = useState<FinanceCategoryId>('bills');
  const [billAccount, setBillAccount] = useState<FinanceAccount>('bank');
  const [billDueDay, setBillDueDay] = useState('1');
  const [billError, setBillError] = useState<string | null>(null);

  // Dedicated Savings Goals State
  const [expandedSavingsIds, setExpandedSavingsIds] = useState<Record<string, boolean>>({});
  const [showSavingsGoalModal, setShowSavingsGoalModal] = useState(false);
  const [editingSavingsGoal, setEditingSavingsGoal] = useState<SavingsGoal | null>(null);
  const [savingsGoalName, setSavingsGoalName] = useState('');
  const [savingsGoalTarget, setSavingsGoalTarget] = useState('');
  const [savingsGoalInitial, setSavingsGoalInitial] = useState('');
  const [savingsGoalColor, setSavingsGoalColor] = useState<string>(SAVINGS_GOAL_COLORS[0]);
  const [savingsGoalNote, setSavingsGoalNote] = useState('');
  const [savingsGoalError, setSavingsGoalError] = useState<string | null>(null);

  // Savings Deposit / Withdraw Modal State
  const [savingsMoveTarget, setSavingsMoveTarget] = useState<SavingsGoal | null>(null);
  const [savingsMoveKind, setSavingsMoveKind] = useState<SavingsMoveKind>('deposit');
  const [savingsMoveAmount, setSavingsMoveAmount] = useState('');
  const [savingsMoveDate, setSavingsMoveDate] = useState(todayDayKey);
  const [savingsMoveNote, setSavingsMoveNote] = useState('');
  const [savingsMoveError, setSavingsMoveError] = useState<string | null>(null);
  const savingsMoveAmountRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const savingsGoals = useMemo(() => finance.savingsGoals ?? [], [finance.savingsGoals]);

  const savingsSummary = useMemo(
    () => computeSavingsSummary(savingsGoals, activeMonth),
    [savingsGoals, activeMonth],
  );

  const financeSummary = useMemo(
    () => computeMonthFinanceSummary(finance, activeMonth),
    [finance, activeMonth],
  );

  const availableAfterSavings = roundMoney(
    financeSummary.allTimeBalance - savingsSummary.totalSaved,
  );
  const monthlyNetAfterSavings = roundMoney(
    financeSummary.net - savingsSummary.netThisMonth,
  );
  const savingsMoveParsedAmount = roundMoney(parseAmountInput(savingsMoveAmount));
  const depositExceedsAvailable =
    savingsMoveKind === 'deposit' &&
    savingsMoveParsedAmount > 0 &&
    savingsMoveParsedAmount > availableAfterSavings + 0.005;

  const debtSummary = useMemo(
    () => computeDebtSummary(finance.debts ?? []),
    [finance.debts],
  );

  const openDebtCount = debtSummary.openOwedToMe.length + debtSummary.openIOwe.length;

  const filteredDebts = useMemo(() => {
    switch (debtFilter) {
      case 'owed_to_me':
        return debtSummary.openOwedToMe;
      case 'i_owe':
        return debtSummary.openIOwe;
      case 'settled':
        return debtSummary.settledDebts;
      case 'open':
      default:
        return [...debtSummary.openOwedToMe, ...debtSummary.openIOwe].sort((a, b) => {
          const aDue = a.dueDayKey?.trim() || null;
          const bDue = b.dueDayKey?.trim() || null;
          if (aDue && bDue && aDue !== bDue) return aDue.localeCompare(bDue);
          if (aDue && !bDue) return -1;
          if (!aDue && bDue) return 1;
          if (a.dayKey !== b.dayKey) return b.dayKey.localeCompare(a.dayKey);
          return b.createdAt.localeCompare(a.createdAt);
        });
    }
  }, [debtFilter, debtSummary]);

  const tripSplitBalances = useMemo(() => {
    const byCurrency = new Map<string, { symbol: string; getBack: number; owe: number }>();
    let hasNonZero = false;
    for (const trip of trips) {
      const rep = computeTripBalances(trip);
      if (Math.abs(rep.myNet) < 0.01) continue;
      hasNonZero = true;
      const entry = byCurrency.get(trip.currencySymbol) ?? {
        symbol: trip.currencySymbol,
        getBack: 0,
        owe: 0,
      };
      if (rep.myNet > 0) entry.getBack = roundMoney(entry.getBack + rep.myNet);
      else entry.owe = roundMoney(entry.owe + Math.abs(rep.myNet));
      byCurrency.set(trip.currencySymbol, entry);
    }
    return {
      hasNonZero,
      entries: Array.from(byCurrency.values()),
    };
  }, [trips]);

  const monthTransactions = useMemo(() => {
    return finance.transactions
      .filter((tx) => tx.dayKey.startsWith(activeMonth))
      .sort((a, b) => {
        if (a.dayKey !== b.dayKey) return b.dayKey.localeCompare(a.dayKey);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [finance.transactions, activeMonth]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return monthTransactions.filter((tx) => {
      if (txFilter !== 'all' && tx.type !== txFilter) return false;
      if (!q) return true;
      const catLabel = FINANCE_CATEGORY_MAP[tx.categoryId]?.label.toLowerCase() ?? '';
      const accLabel = getAccountLabel(tx.account).toLowerCase();
      return (
        tx.title.toLowerCase().includes(q) ||
        (tx.note?.toLowerCase().includes(q) ?? false) ||
        catLabel.includes(q) ||
        accLabel.includes(q)
      );
    });
  }, [monthTransactions, txSearch, txFilter]);

  const incomeBreakdown = useMemo(() => {
    const totals = new Map<FinanceCategoryId, number>();
    let totalIncome = 0;
    for (const tx of monthTransactions) {
      if (tx.type !== 'income') continue;
      totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
      totalIncome += tx.amount;
    }
    return Array.from(totals.entries())
      .map(([categoryId, amount]) => {
        const meta = FINANCE_CATEGORY_MAP[categoryId];
        return {
          categoryId,
          label: meta?.label ?? categoryId,
          colorHex: meta?.colorHex ?? colors.sage,
          amount: roundMoney(amount),
          pct: totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [monthTransactions, colors.sage]);

  const expenseBreakdownSpent = useMemo(
    () => financeSummary.categoryBreakdown.filter((item) => item.spent > 0),
    [financeSummary.categoryBreakdown],
  );

  const spentByExpenseCategory = useMemo(() => {
    const map = new Map<FinanceCategoryId, number>();
    for (const item of financeSummary.categoryBreakdown) {
      map.set(item.categoryId, item.spent);
    }
    return map;
  }, [financeSummary.categoryBreakdown]);

  const txModalCategories = useMemo(
    () => (txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
    [txType],
  );

  const billModalCategories = useMemo(
    () => (billType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
    [billType],
  );

  const handleShareFinanceReport = async () => {
    haptics.tap();
    try {
      await Share.share({
        message: formatMonthFinanceReport(finance, activeMonth),
        title: `Finance Report — ${formatYearMonth(activeMonth)}`,
      });
    } catch {
      // Dismissed or unavailable
    }
  };

  const openAddTxModal = (defaultType: TransactionType = 'expense') => {
    haptics.tap();
    setEditingTx(null);
    setTxType(defaultType);
    setTxAmount('');
    setTxTitle('');
    setTxCategoryId(defaultType === 'income' ? 'salary' : 'food');
    setTxAccount('bank');
    setTxDate(todayDayKey.startsWith(activeMonth) ? todayDayKey : `${activeMonth}-01`);
    setTxNote('');
    setTxError(null);
    setShowTxModal(true);
  };

  const openEditTxModal = (tx: FinanceTransaction) => {
    haptics.select();
    setEditingTx(tx);
    setTxType(tx.type);
    setTxAmount(String(tx.amount));
    setTxTitle(tx.title);
    setTxCategoryId(tx.categoryId);
    setTxAccount(tx.account);
    setTxDate(tx.dayKey);
    setTxNote(tx.note ?? '');
    setTxError(null);
    setShowTxModal(true);
  };

  const handleSwitchTxType = (next: TransactionType) => {
    haptics.select();
    setTxType(next);
    const meta = FINANCE_CATEGORY_MAP[txCategoryId];
    if (!meta || meta.type !== next) {
      setTxCategoryId(next === 'income' ? 'salary' : 'food');
    }
    setTxError(null);
  };

  const handleSaveTransaction = () => {
    const amount = roundMoney(parseAmountInput(txAmount));
    if (amount <= 0) {
      setTxError('Please enter an amount greater than 0.');
      haptics.warning();
      return;
    }

    const trimmedDate = txDate.trim();
    if (!isValidDayKey(trimmedDate)) {
      setTxError('Use a valid date in YYYY-MM-DD format.');
      haptics.warning();
      return;
    }

    const fallbackLabel = FINANCE_CATEGORY_MAP[txCategoryId]?.label ?? 'Transaction';
    const finalTitle = txTitle.trim() || fallbackLabel;

    if (editingTx) {
      updateTransaction(editingTx.id, {
        type: txType,
        amount,
        title: finalTitle,
        categoryId: txCategoryId,
        account: txAccount,
        dayKey: trimmedDate,
        note: txNote.trim(),
      });
      setShowTxModal(false);
      haptics.success();
      showToast('success', `Updated "${finalTitle}"`);
      return;
    }

    const res = addTransaction({
      type: txType,
      amount,
      title: finalTitle,
      categoryId: txCategoryId,
      account: txAccount,
      dayKey: trimmedDate,
      note: txNote.trim() || undefined,
    });

    if (!res.ok) {
      setTxError(res.error ?? 'Could not save entry.');
      haptics.warning();
      return;
    }

    const entryMonth = trimmedDate.slice(0, 7);
    if (entryMonth !== activeMonth) {
      setActiveMonth(entryMonth);
    }
    setShowTxModal(false);
    haptics.success();
    showToast(
      'success',
      `Added ${txType === 'income' ? '+' : '-'}${formatMoney(finance.currencySymbol, amount)}`,
    );
  };

  const handleDeleteTx = (tx: FinanceTransaction, closeModal = false) => {
    haptics.warning();
    Alert.alert(
      'Delete Entry?',
      `Remove "${tx.title}" (${formatMoney(finance.currencySymbol, tx.amount)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteTransaction(tx.id);
            if (closeModal) setShowTxModal(false);
            haptics.tap();
            showToast('success', `Deleted "${tx.title}"`);
          },
        },
      ],
    );
  };

  const openOverallBudgetModal = () => {
    haptics.select();
    setBudgetModalTarget({ kind: 'overall' });
    setBudgetModalValue(finance.monthlyBudget ? String(finance.monthlyBudget) : '');
    setBudgetModalError(null);
  };

  const openCategoryBudgetModal = (categoryId: FinanceCategoryId) => {
    const meta = FINANCE_CATEGORY_MAP[categoryId];
    if (!meta) return;
    haptics.select();
    const existing = finance.categoryBudgets[categoryId];
    setBudgetModalTarget({
      kind: 'category',
      categoryId,
      label: meta.label,
      colorHex: meta.colorHex,
    });
    setBudgetModalValue(existing ? String(existing) : '');
    setBudgetModalError(null);
  };

  const handleSaveBudgetModal = () => {
    if (!budgetModalTarget) return;
    const raw = budgetModalValue.trim();
    const parsed = raw ? roundMoney(parseAmountInput(raw)) : 0;
    if (raw && parsed <= 0) {
      setBudgetModalError('Enter a positive amount, or tap Clear to remove.');
      haptics.warning();
      return;
    }
    const nextVal = parsed > 0 ? parsed : null;
    if (budgetModalTarget.kind === 'overall') {
      setMonthlyBudget(nextVal);
      showToast(
        'success',
        nextVal
          ? `Monthly budget set to ${formatMoney(finance.currencySymbol, nextVal)}`
          : 'Monthly budget cleared',
      );
    } else {
      setCategoryBudget(budgetModalTarget.categoryId, nextVal);
      showToast(
        'success',
        nextVal
          ? `${budgetModalTarget.label} budget: ${formatMoney(finance.currencySymbol, nextVal)}`
          : `${budgetModalTarget.label} budget cleared`,
      );
    }
    haptics.success();
    setBudgetModalTarget(null);
  };

  const handleClearBudgetModal = () => {
    if (!budgetModalTarget) return;
    haptics.tap();
    if (budgetModalTarget.kind === 'overall') {
      setMonthlyBudget(null);
      showToast('success', 'Monthly budget cleared');
    } else {
      setCategoryBudget(budgetModalTarget.categoryId, null);
      showToast('success', `${budgetModalTarget.label} budget cleared`);
    }
    setBudgetModalTarget(null);
  };

  const handleSaveInlineOverallBudget = () => {
    const raw = inlineBudgetInput.trim();
    if (!raw) {
      setMonthlyBudget(null);
      haptics.tap();
      showToast('success', 'Monthly budget cleared');
      return;
    }
    const amount = roundMoney(parseAmountInput(raw));
    if (amount <= 0) {
      haptics.warning();
      showToast('error', 'Budget must be greater than 0.');
      return;
    }
    setMonthlyBudget(amount);
    haptics.success();
    showToast('success', `Monthly budget set to ${formatMoney(finance.currencySymbol, amount)}`);
  };

  const openAddBillModal = () => {
    haptics.tap();
    setBillTitle('');
    setBillType('expense');
    setBillAmount('');
    setBillCategoryId('bills');
    setBillAccount('bank');
    setBillDueDay('5');
    setBillError(null);
    setShowBillModal(true);
  };

  const handleSwitchBillType = (next: TransactionType) => {
    haptics.select();
    setBillType(next);
    const meta = FINANCE_CATEGORY_MAP[billCategoryId];
    if (!meta || meta.type !== next) {
      setBillCategoryId(next === 'income' ? 'salary' : 'bills');
    }
    setBillError(null);
  };

  const handleSaveBill = () => {
    const title = billTitle.trim();
    if (!title) {
      setBillError('Please enter a bill name (e.g. Rent, Internet).');
      haptics.warning();
      return;
    }
    const amount = roundMoney(parseAmountInput(billAmount));
    if (amount <= 0) {
      setBillError('Amount must be greater than 0.');
      haptics.warning();
      return;
    }
    const dueNum = Number.parseInt(billDueDay.replace(/[^0-9]/g, ''), 10);
    const dueDayOfMonth = Number.isFinite(dueNum) ? Math.min(31, Math.max(1, dueNum)) : 1;

    const res = addRecurringBill({
      title,
      type: billType,
      amount,
      categoryId: billCategoryId,
      account: billAccount,
      dueDayOfMonth,
    });

    if (!res.ok) {
      setBillError(res.error ?? 'Could not save recurring bill.');
      haptics.warning();
      return;
    }

    setShowBillModal(false);
    haptics.success();
    showToast('success', `Added recurring bill "${title}"`);
  };

  const handleLogBill = (bill: RecurringBill) => {
    const res = logRecurringBill(bill.id, activeMonth);
    if (!res.ok) {
      haptics.warning();
      showToast('error', res.error ?? 'Could not log bill.');
      return;
    }
    haptics.success();
    showToast(
      'success',
      `Logged "${bill.title}" for ${formatShortMonthFromYM(activeMonth)}`,
    );
  };

  const handleDeleteBill = (bill: RecurringBill) => {
    haptics.warning();
    Alert.alert(
      'Delete Recurring Bill?',
      `Remove "${bill.title}" from your recurring bills? Past logged transactions will stay.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteRecurringBill(bill.id);
            haptics.tap();
            showToast('success', `Deleted "${bill.title}"`);
          },
        },
      ],
    );
  };

  // --- Personal IOU / Debts Handlers ---
  const openAddDebtModal = (defaultDirection: DebtDirection = 'owed_to_me') => {
    haptics.tap();
    setDebtDirection(defaultDirection);
    setDebtPersonName('');
    setDebtAmount('');
    setDebtReason('');
    setDebtDate(todayDayKey);
    setDebtDueDate('');
    setDebtNote('');
    setDebtSyncToFinance(true);
    setDebtAccount('bank');
    setDebtError(null);
    setShowDebtModal(true);
  };

  const handleSaveDebt = () => {
    const personName = debtPersonName.trim();
    if (!personName) {
      setDebtError('Please enter a person name.');
      haptics.warning();
      return;
    }

    const amount = roundMoney(parseAmountInput(debtAmount));
    if (amount <= 0) {
      setDebtError('Please enter an amount greater than 0.');
      haptics.warning();
      return;
    }

    const trimmedDate = debtDate.trim();
    if (!isValidDayKey(trimmedDate)) {
      setDebtError('Use a valid date in YYYY-MM-DD format.');
      haptics.warning();
      return;
    }

    const trimmedDue = debtDueDate.trim();
    if (trimmedDue && !isValidDayKey(trimmedDue)) {
      setDebtError('Due date must be in YYYY-MM-DD format.');
      haptics.warning();
      return;
    }

    const res = addDebt({
      direction: debtDirection,
      personName,
      amount,
      reason: debtReason.trim(),
      dayKey: trimmedDate,
      dueDayKey: trimmedDue || null,
      note: debtNote.trim() || undefined,
      syncToFinance: debtSyncToFinance,
      ...(debtSyncToFinance ? { account: debtAccount } : {}),
    });

    if (!res.ok) {
      setDebtError(res.error ?? 'Could not save IOU.');
      haptics.warning();
      return;
    }

    setShowDebtModal(false);
    setFinanceTab('debts');
    if (debtFilter === 'settled') setDebtFilter('open');
    haptics.success();
    showToast(
      'success',
      debtDirection === 'owed_to_me'
        ? `Added: ${personName} owes you ${formatMoney(finance.currencySymbol, amount)}`
        : `Added: You owe ${personName} ${formatMoney(finance.currencySymbol, amount)}`,
    );
  };

  const openPaymentModal = (debt: DebtRecord) => {
    haptics.select();
    setPaymentDebtTarget(debt);
    setPaymentAmountInput('');
    setPaymentAccount('bank');
    setPaymentError(null);
  };

  const handleSaveDebtPayment = () => {
    if (!paymentDebtTarget) return;
    const payment = roundMoney(parseAmountInput(paymentAmountInput));
    if (payment <= 0) {
      setPaymentError('Please enter a payment amount greater than 0.');
      haptics.warning();
      return;
    }

    const remainingBefore = getDebtRemaining(paymentDebtTarget);
    const shouldSync = paymentDebtTarget.syncToFinance !== false;
    const res = recordDebtPayment(
      paymentDebtTarget.id,
      payment,
      shouldSync ? { account: paymentAccount } : undefined,
    );
    if (!res.ok) {
      setPaymentError(res.error ?? 'Could not record payment.');
      haptics.warning();
      return;
    }

    const personName = paymentDebtTarget.personName;
    const willSettle = payment >= remainingBefore - 0.005;
    setPaymentDebtTarget(null);
    setPaymentAmountInput('');
    setPaymentError(null);
    haptics.success();
    showToast(
      'success',
      willSettle
        ? `Settled in full with ${personName}!`
        : `Recorded ${formatMoney(finance.currencySymbol, payment)} payment (${personName})`,
    );
  };

  const handleMarkDebtPaid = (debt: DebtRecord) => {
    const remaining = getDebtRemaining(debt);
    const remainingText = formatMoney(finance.currencySymbol, remaining);
    const syncNote =
      debt.syncToFinance !== false
        ? debt.direction === 'owed_to_me'
          ? '\n\nThis will also record a matching Income entry in Finance.'
          : '\n\nThis will also record a matching Expense entry in Finance.'
        : '';
    haptics.warning();
    Alert.alert(
      'Are you sure?',
      `Mark ${debt.personName}'s IOU (${remainingText} remaining) as paid in full?${syncNote}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Mark Paid',
          onPress: () => {
            settleDebt(debt.id);
            haptics.success();
            showToast('success', `Marked ${debt.personName}'s IOU as paid`);
          },
        },
      ],
    );
  };

  const handleReopenDebt = (debt: DebtRecord) => {
    reopenDebt(debt.id);
    haptics.tap();
    showToast('success', `Reopened IOU with ${debt.personName}`);
  };

  const handleDeleteDebt = (debt: DebtRecord) => {
    haptics.warning();
    Alert.alert(
      'Delete IOU?',
      `Remove "${debt.personName}" (${formatMoney(finance.currencySymbol, debt.amount)}${
        debt.reason ? ` • ${debt.reason}` : ''
      })?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteDebt(debt.id);
            haptics.tap();
            showToast('success', `Deleted IOU with ${debt.personName}`);
          },
        },
      ],
    );
  };

  const jumpToDebtsFilter = (filter: DebtFilter) => {
    haptics.select();
    setFinanceTab('debts');
    setDebtFilter(filter);
  };

  // --- Dedicated Savings Goals Handlers ---
  const openAddSavingsGoalModal = () => {
    haptics.tap();
    setEditingSavingsGoal(null);
    setSavingsGoalName('');
    setSavingsGoalTarget('');
    setSavingsGoalInitial('');
    setSavingsGoalColor(SAVINGS_GOAL_COLORS[savingsGoals.length % SAVINGS_GOAL_COLORS.length]);
    setSavingsGoalNote('');
    setSavingsGoalError(null);
    setShowSavingsGoalModal(true);
  };

  const openEditSavingsGoalModal = (goal: SavingsGoal) => {
    haptics.select();
    setEditingSavingsGoal(goal);
    setSavingsGoalName(goal.name);
    setSavingsGoalTarget(goal.targetAmount ? String(goal.targetAmount) : '');
    setSavingsGoalInitial('');
    setSavingsGoalColor(goal.colorHex || SAVINGS_GOAL_COLORS[0]);
    setSavingsGoalNote(goal.note ?? '');
    setSavingsGoalError(null);
    setShowSavingsGoalModal(true);
  };

  const handleSaveSavingsGoal = () => {
    const name = savingsGoalName.trim();
    if (!name) {
      setSavingsGoalError('Please enter a goal name.');
      haptics.warning();
      return;
    }

    const rawTarget = savingsGoalTarget.trim();
    let targetAmount: number | null = null;
    if (rawTarget) {
      const parsedTarget = roundMoney(parseAmountInput(rawTarget));
      if (parsedTarget <= 0) {
        setSavingsGoalError('Target amount must be greater than 0, or leave blank.');
        haptics.warning();
        return;
      }
      targetAmount = parsedTarget;
    }

    if (editingSavingsGoal) {
      updateSavingsGoal(editingSavingsGoal.id, {
        name,
        targetAmount,
        colorHex: savingsGoalColor,
        note: savingsGoalNote.trim(),
      });
      setShowSavingsGoalModal(false);
      haptics.success();
      showToast('success', `Updated "${name}"`);
      return;
    }

    const rawInitial = savingsGoalInitial.trim();
    let initialAmount = 0;
    if (rawInitial) {
      const parsedInitial = roundMoney(parseAmountInput(rawInitial));
      if (parsedInitial < 0) {
        setSavingsGoalError('Initial deposit cannot be negative.');
        haptics.warning();
        return;
      }
      initialAmount = parsedInitial;
    }

    const res = addSavingsGoal({
      name,
      targetAmount,
      initialAmount,
      colorHex: savingsGoalColor,
      note: savingsGoalNote.trim() || undefined,
      dayKey: todayDayKey,
    });

    if (!res.ok) {
      setSavingsGoalError(res.error ?? 'Could not save savings goal.');
      haptics.warning();
      return;
    }

    setShowSavingsGoalModal(false);
    setFinanceTab('savings');
    haptics.success();
    showToast('success', `Created savings goal "${name}"`);
  };

  const handleQuickAddStarterGoal = (starter: (typeof SAVINGS_STARTER_GOALS)[number]) => {
    const res = addSavingsGoal({
      name: starter.name,
      targetAmount: starter.targetAmount,
      initialAmount: 0,
      colorHex: starter.colorHex,
      dayKey: todayDayKey,
    });
    if (!res.ok) {
      haptics.warning();
      showToast('error', res.error ?? 'Could not create goal.');
      return;
    }
    haptics.success();
    showToast('success', `Added "${starter.name}" goal`);
  };

  const handleDeleteSavingsGoal = (goal: SavingsGoal, closeModal = false) => {
    haptics.warning();
    Alert.alert(
      'Delete Savings Goal?',
      `Remove "${goal.name}" (${formatMoney(finance.currencySymbol, goal.currentAmount)} saved) and its history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSavingsGoal(goal.id);
            if (closeModal) setShowSavingsGoalModal(false);
            haptics.tap();
            showToast('success', `Deleted "${goal.name}"`);
          },
        },
      ],
    );
  };

  const openSavingsMoveModal = (goal: SavingsGoal, kind: SavingsMoveKind) => {
    haptics.select();
    setSavingsMoveTarget(goal);
    setSavingsMoveKind(kind);
    setSavingsMoveAmount('');
    setSavingsMoveDate(todayDayKey);
    setSavingsMoveNote('');
    setSavingsMoveError(null);
  };

  const handleSaveSavingsMove = () => {
    if (!savingsMoveTarget) return;
    const amount = roundMoney(parseAmountInput(savingsMoveAmount));
    if (amount <= 0) {
      setSavingsMoveError('Please enter an amount greater than 0.');
      haptics.warning();
      return;
    }

    const trimmedDate = savingsMoveDate.trim();
    if (!isValidDayKey(trimmedDate)) {
      setSavingsMoveError('Use a valid date in YYYY-MM-DD format.');
      haptics.warning();
      return;
    }

    const res = recordSavingsMove(
      savingsMoveTarget.id,
      savingsMoveKind,
      amount,
      trimmedDate,
      savingsMoveNote.trim() || undefined,
    );

    if (!res.ok) {
      setSavingsMoveError(res.error ?? 'Could not record savings update.');
      haptics.warning();
      return;
    }

    const goalName = savingsMoveTarget.name;
    setSavingsMoveTarget(null);
    haptics.success();
    showToast(
      'success',
      savingsMoveKind === 'deposit'
        ? `Deposited ${formatMoney(finance.currencySymbol, amount)} to ${goalName}`
        : `Withdrew ${formatMoney(finance.currencySymbol, amount)} from ${goalName}`,
    );
  };

  const toggleSavingsExpanded = (goalId: string) => {
    haptics.select();
    setExpandedSavingsIds((prev) => ({ ...prev, [goalId]: !prev[goalId] }));
  };

  // =========================================================================
  // SPLIT WITH FRIENDS STATE & HANDLERS (100% preserved!)
  // =========================================================================
  const [selectedTripId, setSelectedTripId] = useState<string | null>(
    () => trips[0]?.id ?? null,
  );
  const [subTab, setSubTab] = useState<SubTab>('expenses');

  // Members sub-tab inline input
  const [newMemberName, setNewMemberName] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const memberInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Trip switcher modal
  const [showTripPicker, setShowTripPicker] = useState(false);
  const [tripSearch, setTripSearch] = useState('');

  // Create Trip modal
  const [showCreateTrip, setShowCreateTrip] = useState(false);
  const [tripNameInput, setTripNameInput] = useState('');
  const [tripCurrency, setTripCurrency] = useState('₹');
  const [tripFriendsRaw, setTripFriendsRaw] = useState('');
  const [tripFriendChips, setTripFriendChips] = useState<string[]>([]);
  const [createTripError, setCreateTripError] = useState<string | null>(null);

  // Add Expense modal
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('food');
  const [expPaidById, setExpPaidById] = useState('');
  const [expSplitMode, setExpSplitMode] = useState<'equal' | 'exact'>('equal');
  const [expParticipantIds, setExpParticipantIds] = useState<string[]>([]);
  const [expExactMap, setExpExactMap] = useState<Record<string, string>>({});
  const [expNote, setExpNote] = useState('');
  const [expError, setExpError] = useState<string | null>(null);

  const activeTrip: SplitTrip | null = useMemo(() => {
    if (trips.length === 0) return null;
    if (selectedTripId) {
      const found = trips.find((t) => t.id === selectedTripId);
      if (found) return found;
    }
    return trips[0];
  }, [trips, selectedTripId]);

  useEffect(() => {
    if (activeTrip && activeTrip.id !== selectedTripId) {
      setSelectedTripId(activeTrip.id);
    } else if (!activeTrip && selectedTripId !== null) {
      setSelectedTripId(null);
    }
  }, [activeTrip, selectedTripId]);

  useEffect(() => {
    setMemberError(null);
  }, [activeTrip?.id]);

  const report = useMemo(
    () => (activeTrip ? computeTripBalances(activeTrip) : null),
    [activeTrip],
  );

  const tripPickerItems = useMemo(
    () =>
      trips.map((trip) => {
        const rep = computeTripBalances(trip);
        return {
          trip,
          totalSpent: rep.totalSpent,
          myNet: rep.myNet,
        };
      }),
    [trips],
  );

  const filteredTripPickerItems = useMemo(() => {
    const q = tripSearch.trim().toLowerCase();
    if (!q) return tripPickerItems;
    return tripPickerItems.filter((item) => item.trip.name.toLowerCase().includes(q));
  }, [tripPickerItems, tripSearch]);

  const memberById = useMemo(() => {
    const map = new Map<string, SplitTrip['members'][number]>();
    if (activeTrip) {
      for (const m of activeTrip.members) map.set(m.id, m);
    }
    return map;
  }, [activeTrip]);

  const categoryPalette = useMemo(
    () =>
      ({
        food: {
          bg: colors.peachSoft,
          fg: isNight ? colors.peach : colors.peachDark,
          border: colors.peach,
        },
        stay: {
          bg: colors.lavenderSoft,
          fg: isNight ? colors.lavender : colors.lavenderDark,
          border: colors.lavender,
        },
        travel: {
          bg: colors.skySoft,
          fg: isNight ? colors.sky : colors.skyDark,
          border: colors.sky,
        },
        shopping: {
          bg: colors.blushSoft,
          fg: isNight ? colors.blush : colors.blushDark,
          border: colors.blush,
        },
        activity: {
          bg: colors.honeySoft,
          fg: isNight ? colors.honey : colors.honeyDark,
          border: colors.honey,
        },
        other: {
          bg: colors.sageSoft,
          fg: isNight ? colors.sage : colors.sageDark,
          border: colors.sage,
        },
      }) satisfies Record<ExpenseCategory, { bg: string; fg: string; border: string }>,
    [colors, isNight],
  );

  // --- Split Handlers ---
  const openCreateTripModal = () => {
    haptics.tap();
    setTripNameInput('');
    setTripCurrency(finance.currencySymbol || '₹');
    setTripFriendsRaw('');
    setTripFriendChips([]);
    setCreateTripError(null);
    setShowCreateTrip(true);
  };

  const addPendingFriendChips = () => {
    const pieces = tripFriendsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    setTripFriendChips((prev) => {
      const next = [...prev];
      for (const p of pieces) {
        if (!next.some((existing) => existing.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      }
      return next;
    });
    setTripFriendsRaw('');
    haptics.select();
  };

  const handleCreateTripSubmit = () => {
    const name = tripNameInput.trim();
    if (!name) {
      setCreateTripError('Please enter a trip or group name.');
      haptics.warning();
      return;
    }

    const fromInput = tripFriendsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedFriends: string[] = [...tripFriendChips];
    for (const f of fromInput) {
      if (!mergedFriends.some((existing) => existing.toLowerCase() === f.toLowerCase())) {
        mergedFriends.push(f);
      }
    }

    const created = createTrip(name, tripCurrency, mergedFriends);
    setSelectedTripId(created.id);
    setSubTab('expenses');
    setShowCreateTrip(false);
    haptics.success();
    showToast('success', `Created "${created.name}"`);
  };

  const handleShareTrip = async () => {
    if (!activeTrip) return;
    haptics.tap();
    try {
      await Share.share({
        message: formatTripShareSummary(activeTrip),
        title: `${activeTrip.name} — Split Summary`,
      });
    } catch {
      // Dismissed or unavailable
    }
  };

  const handleDeleteTrip = () => {
    if (!activeTrip) return;
    haptics.warning();
    Alert.alert(
      'Delete Trip?',
      `Remove "${activeTrip.name}" and all its expenses and settlements? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const deletedName = activeTrip.name;
            deleteTrip(activeTrip.id);
            haptics.tap();
            showToast('success', `Deleted "${deletedName}"`);
          },
        },
      ],
    );
  };

  const handleQuickAddFriend = () => {
    haptics.select();
    setSubTab('members');
    setTimeout(() => {
      memberInputRef.current?.focus();
    }, 120);
  };

  const handleAddMember = () => {
    if (!activeTrip) return;
    const trimmed = newMemberName.trim();
    if (!trimmed) {
      setMemberError('Enter a friend name first.');
      haptics.warning();
      return;
    }
    const res = addTripMember(activeTrip.id, trimmed);
    if (!res.ok) {
      setMemberError(res.error ?? 'Could not add friend.');
      haptics.warning();
      return;
    }
    setMemberError(null);
    setNewMemberName('');
    haptics.success();
    showToast('success', `${trimmed} joined ${activeTrip.name}`);
  };

  const handleRemoveMember = (memberId: string, memberName: string) => {
    if (!activeTrip) return;
    const res = removeTripMember(activeTrip.id, memberId);
    if (!res.ok) {
      const msg = res.error ?? `Cannot remove ${memberName}.`;
      setMemberError(msg);
      haptics.warning();
      Alert.alert('Cannot Remove Member', msg);
      return;
    }
    setMemberError(null);
    haptics.tap();
    showToast('success', `Removed ${memberName}`);
  };

  const openAddExpenseModal = () => {
    if (!activeTrip) return;
    haptics.tap();
    const me = activeTrip.members.find((m) => m.isMe) ?? activeTrip.members[0];
    setExpTitle('');
    setExpAmount('');
    setExpCategory('food');
    setExpPaidById(me?.id ?? '');
    setExpSplitMode('equal');
    setExpParticipantIds(activeTrip.members.map((m) => m.id));
    setExpExactMap({});
    setExpNote('');
    setExpError(null);
    setShowAddExpense(true);
  };

  const toggleParticipant = (memberId: string) => {
    haptics.select();
    setExpError(null);
    setExpParticipantIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const selectAllParticipants = () => {
    if (!activeTrip) return;
    haptics.select();
    setExpError(null);
    setExpParticipantIds(activeTrip.members.map((m) => m.id));
  };

  const prefillExactEvenly = () => {
    if (!activeTrip) return;
    const total = roundMoney(parseAmountInput(expAmount));
    const targets =
      expParticipantIds.length > 0
        ? expParticipantIds
        : activeTrip.members.map((m) => m.id);
    if (total <= 0 || targets.length === 0) return;

    const totalCents = Math.round(total * 100);
    const base = Math.floor(totalCents / targets.length);
    const remainder = totalCents - base * targets.length;
    const nextMap: Record<string, string> = {};
    targets.forEach((id, idx) => {
      const cents = base + (idx < remainder ? 1 : 0);
      nextMap[id] = (cents / 100).toFixed(2).replace(/\.00$/, '');
    });
    setExpParticipantIds(targets);
    setExpExactMap(nextMap);
    setExpError(null);
    haptics.select();
  };

  const expTotalNumber = useMemo(() => roundMoney(parseAmountInput(expAmount)), [expAmount]);

  const exactSumInfo = useMemo(() => {
    const sum = expParticipantIds.reduce(
      (acc, id) => acc + roundMoney(parseAmountInput(expExactMap[id] ?? '')),
      0,
    );
    const roundedSum = roundMoney(sum);
    const remaining = roundMoney(expTotalNumber - roundedSum);
    return { sum: roundedSum, remaining };
  }, [expParticipantIds, expExactMap, expTotalNumber]);

  const handleSaveExpense = () => {
    if (!activeTrip) return;
    const title = expTitle.trim();
    const amount = roundMoney(parseAmountInput(expAmount));

    let exactShares: ExpenseShare[] | undefined;
    if (expSplitMode === 'exact') {
      exactShares = expParticipantIds.map((memberId) => ({
        memberId,
        amount: roundMoney(parseAmountInput(expExactMap[memberId] ?? '')),
      }));
    }

    const res = addTripExpense(activeTrip.id, {
      title,
      amount,
      category: expCategory,
      paidById: expPaidById,
      splitMode: expSplitMode,
      participantIds: expParticipantIds,
      ...(exactShares ? { exactShares } : {}),
      dayKey: todayDayKey,
      note: expNote,
    });

    if (!res.ok) {
      setExpError(res.error ?? 'Could not save expense.');
      haptics.warning();
      return;
    }

    setShowAddExpense(false);
    setSubTab('expenses');
    haptics.success();
    showToast('success', `Added "${title}"`);
  };

  const handleDeleteExpense = (expenseId: string, expenseTitle: string) => {
    if (!activeTrip) return;
    haptics.warning();
    Alert.alert('Delete Expense?', `Remove "${expenseTitle}" from ${activeTrip.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTripExpense(activeTrip.id, expenseId);
          haptics.tap();
          showToast('success', `Deleted "${expenseTitle}"`);
        },
      },
    ]);
  };

  const handleSettleUp = (
    fromId: string,
    fromName: string,
    toId: string,
    toName: string,
    amount: number,
  ) => {
    if (!activeTrip) return;
    const formatted = formatMoney(activeTrip.currencySymbol, amount);
    haptics.tap();
    Alert.alert(
      'Record Settlement',
      `Mark that ${fromName} paid ${toName} ${formatted}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle Up',
          onPress: () => {
            const res = recordTripSettlement(
              activeTrip.id,
              fromId,
              toId,
              amount,
              todayDayKey,
            );
            if (!res.ok) {
              haptics.warning();
              showToast('error', res.error ?? 'Could not record settlement.');
              return;
            }
            haptics.success();
            showToast('success', `Settled! ${fromName} paid ${toName} ${formatted}`);
          },
        },
      ],
    );
  };

  const sortedExpenses = useMemo(() => {
    if (!activeTrip) return [];
    return [...activeTrip.expenses].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }, [activeTrip]);

  const sortedSettlements = useMemo(() => {
    if (!activeTrip) return [];
    return [...activeTrip.settlements].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }, [activeTrip]);

  const myNetMeta = useMemo(() => {
    if (!activeTrip || !report) return null;
    if (Math.abs(report.myNet) < 0.01) {
      return {
        label: 'Your Net',
        value: 'All settled!',
        color: skyInk,
        bg: colors.skySoft,
      };
    }
    const amt = formatMoney(activeTrip.currencySymbol, Math.abs(report.myNet));
    if (report.myNet > 0) {
      return {
        label: 'You get back',
        value: `+${amt}`,
        color: sageInk,
        bg: colors.sageSoft,
      };
    }
    return {
      label: 'You owe',
      value: amt,
      color: blushInk,
      bg: colors.blushSoft,
    };
  }, [activeTrip, report, skyInk, sageInk, blushInk, colors.skySoft, colors.sageSoft, colors.blushSoft]);

  const equalPerPersonPreview = useMemo(() => {
    if (expSplitMode !== 'equal' || expParticipantIds.length === 0 || expTotalNumber <= 0) {
      return null;
    }
    return roundMoney(expTotalNumber / expParticipantIds.length);
  }, [expSplitMode, expParticipantIds.length, expTotalNumber]);

  // Overall budget visual styling
  const overallBudgetTone = useMemo(() => {
    if (!financeSummary.budgetStatus) return null;
    return budgetColorForPct(financeSummary.budgetStatus.pct, colors, isNight);
  }, [financeSummary.budgetStatus, colors, isNight]);

  const yesterdayDayKey = useMemo(() => shiftDayKey(todayDayKey, -1), [todayDayKey]);

  const isCurrentMonth = activeMonth === todayDayKey.slice(0, 7);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <GlassBackdrop />
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            haptics.tap();
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[
            styles.backBtn,
            {
              backgroundColor: colors.creamCard,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={20} color={colors.ink} strokeWidth={2.4} />
        </Pressable>

        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.ink }]} numberOfLines={1}>
            Finance &amp; Split
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.inkMuted }]} numberOfLines={1}>
            Budgets, cashflow &amp; friend trips
          </Text>
        </View>

        <TactileButton
          label={
            mode === 'finance'
              ? financeTab === 'debts'
                ? 'IOU'
                : financeTab === 'savings'
                  ? 'Goal'
                  : financeTab === 'plan' && planSubTab === 'bills'
                    ? 'Bill'
                    : 'Entry'
              : 'Trip'
          }
          size="sm"
          variant="peach"
          icon={<Plus size={14} color={colors.inkInverse} strokeWidth={2.8} />}
          onPress={() => {
            if (mode === 'finance') {
              if (financeTab === 'debts') openAddDebtModal('owed_to_me');
              else if (financeTab === 'savings') openAddSavingsGoalModal();
              else if (financeTab === 'plan' && planSubTab === 'bills') openAddBillModal();
              else openAddTxModal('expense');
            } else {
              openCreateTripModal();
            }
          }}
        />
      </View>

      {/* Top 2-Way Mode Switcher */}
      <View style={styles.modeWrap}>
        <View
          style={[
            styles.modeBar,
            {
              backgroundColor: colors.creamMuted,
              borderColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              haptics.select();
              setMode('finance');
            }}
            style={[
              styles.modePill,
              mode === 'finance' && {
                backgroundColor: colors.creamCard,
                borderColor: colors.borderStrong,
                borderWidth: 1.5,
              },
            ]}
          >
            <Wallet
              size={15}
              color={mode === 'finance' ? peachInk : colors.inkMuted}
              strokeWidth={2.4}
            />
            <Text
              style={[
                styles.modeLabel,
                { color: mode === 'finance' ? colors.ink : colors.inkMuted },
              ]}
            >
              Finance
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              haptics.select();
              setMode('split');
            }}
            style={[
              styles.modePill,
              mode === 'split' && {
                backgroundColor: colors.creamCard,
                borderColor: colors.borderStrong,
                borderWidth: 1.5,
              },
            ]}
          >
            <Users
              size={15}
              color={mode === 'split' ? peachInk : colors.inkMuted}
              strokeWidth={2.4}
            />
            <Text
              style={[
                styles.modeLabel,
                { color: mode === 'split' ? colors.ink : colors.inkMuted },
              ]}
            >
              Split ({trips.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Feedback Banner */}
      {feedbackBanner ? (
        <View style={styles.bannerWrap}>
          <View
            style={[
              styles.banner,
              {
                backgroundColor:
                  feedbackBanner.kind === 'success' ? colors.sageSoft : colors.dangerSoft,
                borderColor:
                  feedbackBanner.kind === 'success' ? colors.sage : colors.danger,
              },
            ]}
          >
            {feedbackBanner.kind === 'success' ? (
              <CheckCircle2 size={16} color={sageInk} strokeWidth={2.4} />
            ) : (
              <AlertCircle size={16} color={dangerInk} strokeWidth={2.4} />
            )}
            <Text
              style={[
                styles.bannerText,
                { color: feedbackBanner.kind === 'success' ? sageInk : dangerInk },
              ]}
              numberOfLines={2}
            >
              {feedbackBanner.message}
            </Text>
            <Pressable
              onPress={() => setFeedbackBanner(null)}
              hitSlop={8}
              accessibilityLabel="Dismiss message"
            >
              <X size={15} color={feedbackBanner.kind === 'success' ? sageInk : dangerInk} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ================================================================= */}
        {/* MODE 1: PERSONAL FINANCE MANAGER                                  */}
        {/* ================================================================= */}
        {mode === 'finance' ? (
          <>
            {/* Month Switcher + Currency + Share Row */}
            <View style={styles.monthBarRow}>
              <View
                style={[
                  styles.monthSwitcher,
                  {
                    backgroundColor: colors.creamCard,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setActiveMonth((m) => shiftYearMonth(m, -1));
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  style={[styles.monthNavBtn, { backgroundColor: colors.creamMuted }]}
                >
                  <ChevronLeft size={17} color={colors.ink} strokeWidth={2.5} />
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (!isCurrentMonth) {
                      haptics.select();
                      setActiveMonth(todayDayKey.slice(0, 7));
                    }
                  }}
                  style={styles.monthLabelWrap}
                >
                  <Text
                    style={[styles.monthLabelText, { color: colors.ink }]}
                    numberOfLines={1}
                  >
                    {formatYearMonth(activeMonth)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    haptics.select();
                    setActiveMonth((m) => shiftYearMonth(m, 1));
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  style={[styles.monthNavBtn, { backgroundColor: colors.creamMuted }]}
                >
                  <ChevronRight size={17} color={colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  haptics.select();
                  setShowCurrencyPicker(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Change currency"
                style={[
                  styles.currencyChip,
                  {
                    backgroundColor: colors.creamCard,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.currencyChipText, { color: colors.ink }]}>
                  {finance.currencySymbol}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleShareFinanceReport}
                accessibilityRole="button"
                accessibilityLabel="Share monthly report"
                style={[
                  styles.iconActionBtn,
                  {
                    backgroundColor: colors.creamCard,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Share2 size={16} color={colors.inkSoft} strokeWidth={2.3} />
              </Pressable>
            </View>

            {/* Spacious 4-Tab Top-Level Finance Bar */}
            <View
              style={[
                styles.financeTabBar,
                {
                  backgroundColor: colors.creamMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              {(
                [
                  { id: 'transactions', label: 'Entries', Icon: Receipt },
                  { id: 'savings', label: 'Savings', Icon: PiggyBank },
                  { id: 'debts', label: 'Debts', Icon: HandCoins, count: openDebtCount },
                  { id: 'plan', label: 'Plan', Icon: SlidersHorizontal },
                ] as {
                  id: FinanceTab;
                  label: string;
                  Icon: typeof Receipt;
                  count?: number;
                }[]
              ).map(({ id, label, Icon, count }) => {
                const active = financeTab === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => {
                      haptics.select();
                      setFinanceTab(id);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={label}
                    style={[
                      styles.financeTabItem,
                      active && {
                        backgroundColor: colors.peachSoft,
                        borderColor: isNight ? colors.peachDark : colors.peach,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <View style={styles.financeTabIconWrap}>
                      <Icon
                        size={18}
                        color={active ? peachInk : colors.inkMuted}
                        strokeWidth={active ? 2.4 : 2}
                      />
                      {count && count > 0 ? (
                        <View
                          style={[
                            styles.financeTabDot,
                            {
                              backgroundColor: colors.peach,
                              borderColor: active ? colors.peachSoft : colors.creamMuted,
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.financeTabLabel,
                        { color: active ? peachInk : colors.inkMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* SUB-TAB 1: ENTRIES */}
            {financeTab === 'transactions' ? (
              <View style={styles.section}>
                {/* Calm, Theme-Harmonious Hero Cashflow Card */}
                <SoftCard
                  tint={colors.creamCard}
                  borderColor={colors.border}
                  lipColor={colors.lipNeutral}
                  lipHeight={4}
                  contentStyle={styles.heroCard}
                >
                  <View style={styles.heroTopRow}>
                    <View style={styles.flex}>
                      <Text style={[styles.heroEyebrow, { color: colors.inkMuted }]}>
                        NET BALANCE • {formatShortMonthFromYM(activeMonth).toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.heroBigValue,
                          {
                            color:
                              monthlyNetAfterSavings < -0.005 ? dangerInk : colors.ink,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatSignedMoney(finance.currencySymbol, monthlyNetAfterSavings)}
                      </Text>
                      {savingsSummary.totalSaved > 0 || Math.abs(savingsSummary.netThisMonth) > 0.005 ? (
                        <Pressable
                          onPress={() => {
                            haptics.select();
                            setFinanceTab('savings');
                          }}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="View Savings goals"
                          style={styles.heroWalletLink}
                        >
                          <PiggyBank
                            size={12}
                            color={availableAfterSavings >= 0 ? sageInk : honeyInk}
                            strokeWidth={2.3}
                          />
                          <View style={styles.heroAvailableTextCol}>
                            <Text style={[styles.heroWalletText, { color: colors.inkMuted }]}>
                              {Math.abs(savingsSummary.netThisMonth) > 0.005
                                ? `Cashflow ${formatSignedMoney(finance.currencySymbol, financeSummary.net)} ${
                                    savingsSummary.netThisMonth > 0 ? '− Saved' : '+ Withdrawn'
                                  } ${formatMoney(finance.currencySymbol, Math.abs(savingsSummary.netThisMonth))}`
                                : `Total saved: ${formatMoney(finance.currencySymbol, savingsSummary.totalSaved)}`}
                            </Text>
                            {Math.abs(availableAfterSavings - monthlyNetAfterSavings) > 0.005 ? (
                              <Text style={[styles.heroAvailableSub, { color: colors.inkMuted }]}>
                                All-time net (after savings):{' '}
                                <Text
                                  style={{
                                    fontFamily: fonts.extraBold,
                                    color: availableAfterSavings >= 0 ? sageInk : honeyInk,
                                  }}
                                >
                                  {availableAfterSavings < -0.005 ? '-' : ''}
                                  {formatMoney(
                                    finance.currencySymbol,
                                    Math.abs(availableAfterSavings),
                                  )}
                                </Text>
                              </Text>
                            ) : null}
                          </View>
                          <ChevronRight size={12} color={colors.inkMuted} strokeWidth={2.4} />
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => {
                            haptics.select();
                            setFinanceTab('plan');
                            setPlanSubTab('categories');
                          }}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="View account balances in Stats"
                          style={styles.heroWalletLink}
                        >
                          <Wallet size={12} color={colors.inkMuted} strokeWidth={2.3} />
                          {Math.abs(financeSummary.allTimeBalance - financeSummary.net) > 0.005 ? (
                            <Text style={[styles.heroWalletText, { color: colors.inkMuted }]}>
                              All-time balance:{' '}
                              <Text style={{ fontFamily: fonts.extraBold, color: colors.inkSoft }}>
                                {financeSummary.allTimeBalance < -0.005 ? '-' : ''}
                                {formatMoney(
                                  finance.currencySymbol,
                                  Math.abs(financeSummary.allTimeBalance),
                                )}
                              </Text>{' '}
                              (includes past months)
                            </Text>
                          ) : (
                            <Text style={[styles.heroWalletText, { color: colors.inkMuted }]}>
                              View accounts
                            </Text>
                          )}
                          <ChevronRight size={12} color={colors.inkMuted} strokeWidth={2.4} />
                        </Pressable>
                      )}
                    </View>

                    {financeSummary.savingsRate !== null ? (
                      <View
                        style={[
                          styles.savingsPill,
                          {
                            backgroundColor:
                              financeSummary.net >= 0 ? colors.sageSoft : colors.dangerSoft,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {financeSummary.net >= 0 ? (
                          <TrendingUp size={12} color={sageInk} strokeWidth={2.5} />
                        ) : (
                          <TrendingDown size={12} color={dangerInk} strokeWidth={2.5} />
                        )}
                        <Text
                          style={[
                            styles.savingsPillText,
                            { color: financeSummary.net >= 0 ? sageInk : dangerInk },
                          ]}
                        >
                          {financeSummary.savingsRate}% saved
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Spacious 2-Column Income | Expense Row */}
                  <View style={styles.heroStatsRow}>
                    <View
                      style={[
                        styles.heroStatBox,
                        { backgroundColor: colors.creamDeep, borderColor: colors.border },
                      ]}
                    >
                      <View style={styles.heroStatLabelRow}>
                        <View style={[styles.heroStatDot, { backgroundColor: sageInk }]} />
                        <Text style={[styles.heroStatLabel, { color: colors.inkMuted }]}>
                          INCOME
                        </Text>
                      </View>
                      <Text
                        style={[styles.heroStatValue, { color: sageInk }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        +{formatMoney(finance.currencySymbol, financeSummary.income)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.heroStatBox,
                        { backgroundColor: colors.creamDeep, borderColor: colors.border },
                      ]}
                    >
                      <View style={styles.heroStatLabelRow}>
                        <View style={[styles.heroStatDot, { backgroundColor: blushInk }]} />
                        <Text style={[styles.heroStatLabel, { color: colors.inkMuted }]}>
                          EXPENSE
                        </Text>
                      </View>
                      <Text
                        style={[styles.heroStatValue, { color: blushInk }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        -{formatMoney(finance.currencySymbol, financeSummary.expense)}
                      </Text>
                    </View>
                  </View>

                  {/* Slim Tappable Monthly Budget Progress Bar */}
                  {financeSummary.budgetStatus && overallBudgetTone ? (
                    <Pressable
                      onPress={openOverallBudgetModal}
                      accessibilityRole="button"
                      accessibilityLabel="Edit monthly budget"
                      style={[
                        styles.budgetBarCard,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.labelRowBetween}>
                        <Text style={[styles.budgetBarTitle, { color: colors.ink }]}>
                          Monthly Budget{' '}
                          <Text style={{ color: overallBudgetTone.ink }}>
                            • {financeSummary.budgetStatus.pct}%
                          </Text>
                        </Text>
                        <Text
                          style={[
                            styles.budgetBarMeta,
                            { color: overallBudgetTone.ink },
                          ]}
                        >
                          {financeSummary.budgetStatus.isOver
                            ? `Over ${formatMoney(
                                finance.currencySymbol,
                                financeSummary.budgetStatus.spent -
                                  financeSummary.budgetStatus.budget,
                              )}`
                            : `${formatMoney(
                                finance.currencySymbol,
                                financeSummary.budgetStatus.remaining,
                              )} left`}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: colors.creamMuted },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(100, Math.max(0, financeSummary.budgetStatus.pct))}%`,
                              backgroundColor: overallBudgetTone.bar,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.budgetBarSub, { color: colors.inkMuted }]}>
                        {formatMoney(finance.currencySymbol, financeSummary.budgetStatus.spent)} of{' '}
                        {formatMoney(finance.currencySymbol, financeSummary.budgetStatus.budget)} • Tap to edit
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={openOverallBudgetModal}
                      accessibilityRole="button"
                      accessibilityLabel="Set monthly budget"
                      style={[
                        styles.setBudgetBtn,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <SlidersHorizontal size={13} color={peachInk} strokeWidth={2.4} />
                      <Text style={[styles.setBudgetBtnText, { color: peachInk }]}>
                        Set monthly budget
                      </Text>
                    </Pressable>
                  )}
                </SoftCard>

                {/* Compact + Expense | + Income Row */}
                <View style={styles.quickActionRow}>
                  <Pressable
                    onPress={() => openAddTxModal('expense')}
                    accessibilityRole="button"
                    accessibilityLabel="Add Expense"
                    style={[
                      styles.quickAddCardBtn,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.quickAddIconCircle,
                        { backgroundColor: colors.blushSoft },
                      ]}
                    >
                      <ArrowUpRight size={14} color={blushInk} strokeWidth={2.7} />
                    </View>
                    <Text style={[styles.quickAddLabel, { color: colors.ink }]}>
                      + Expense
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openAddTxModal('income')}
                    accessibilityRole="button"
                    accessibilityLabel="Add Income"
                    style={[
                      styles.quickAddCardBtn,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.quickAddIconCircle,
                        { backgroundColor: colors.sageSoft },
                      ]}
                    >
                      <ArrowDownLeft size={14} color={sageInk} strokeWidth={2.7} />
                    </View>
                    <Text style={[styles.quickAddLabel, { color: colors.ink }]}>
                      + Income
                    </Text>
                  </Pressable>
                </View>

                {/* Compact Filter Row + Search Toggle Icon */}
                <View style={styles.filterRow}>
                  {(['all', 'income', 'expense'] as const).map((f) => {
                    const active = txFilter === f;
                    const activeBg =
                      f === 'income'
                        ? colors.sageSoft
                        : f === 'expense'
                          ? colors.blushSoft
                          : colors.peachSoft;
                    const activeBorder =
                      f === 'income'
                        ? colors.sage
                        : f === 'expense'
                          ? colors.blush
                          : colors.peach;
                    const activeInk =
                      f === 'income' ? sageInk : f === 'expense' ? blushInk : peachInk;
                    return (
                      <Pressable
                        key={f}
                        onPress={() => {
                          haptics.select();
                          setTxFilter(f);
                        }}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? activeBg : colors.creamCard,
                            borderColor: active ? activeBorder : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            { color: active ? activeInk : colors.inkMuted },
                          ]}
                        >
                          {f === 'all' ? 'All' : f === 'income' ? 'Income' : 'Expense'}
                        </Text>
                      </Pressable>
                    );
                  })}
                  <View style={styles.flex} />
                  <Text style={[styles.countHint, { color: colors.inkMuted }]}>
                    {filteredTransactions.length}
                  </Text>
                  <Pressable
                    onPress={() => {
                      haptics.select();
                      if (showTxSearch) {
                        setShowTxSearch(false);
                        setTxSearch('');
                      } else {
                        setShowTxSearch(true);
                      }
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={showTxSearch ? 'Close search' : 'Search entries'}
                    style={[
                      styles.searchToggleBtn,
                      {
                        backgroundColor:
                          showTxSearch || txSearch.length > 0
                            ? colors.peachSoft
                            : colors.creamCard,
                        borderColor:
                          showTxSearch || txSearch.length > 0
                            ? colors.peach
                            : colors.border,
                      },
                    ]}
                  >
                    {showTxSearch ? (
                      <X size={14} color={peachInk} strokeWidth={2.5} />
                    ) : (
                      <Search
                        size={14}
                        color={txSearch.length > 0 ? peachInk : colors.inkMuted}
                        strokeWidth={2.4}
                      />
                    )}
                  </Pressable>
                </View>

                {/* Expandable Search Bar (shown only when toggled open) */}
                {showTxSearch ? (
                  <View
                    style={[
                      styles.searchWrap,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <Search size={16} color={colors.inkMuted} strokeWidth={2.3} />
                    <TextInput
                      value={txSearch}
                      onChangeText={setTxSearch}
                      placeholder="Search title, note, category..."
                      placeholderTextColor={colors.inkMuted}
                      autoFocus
                      style={[styles.searchInput, { color: colors.ink }]}
                    />
                    {txSearch.length > 0 ? (
                      <Pressable onPress={() => setTxSearch('')} hitSlop={8}>
                        <X size={15} color={colors.inkMuted} strokeWidth={2.5} />
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                {/* Transaction List or Cozy Empty State */}
                {monthTransactions.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <View
                      style={[
                        styles.emptyIconSmall,
                        {
                          backgroundColor: colors.peachSoft,
                          borderColor: isNight ? colors.peachDark : colors.peach,
                        },
                      ]}
                    >
                      <Wallet size={28} color={peachInk} strokeWidth={2.1} />
                    </View>
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      No entries in {formatShortMonthFromYM(activeMonth)}
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Log your income, meals, bills, and savings to see where your money goes.
                    </Text>
                    <TactileButton
                      label="Add First Transaction"
                      variant="peach"
                      size="md"
                      fullWidth
                      icon={<Plus size={16} color={colors.inkInverse} strokeWidth={2.8} />}
                      onPress={() => openAddTxModal('expense')}
                      style={{ marginTop: 6 }}
                    />
                  </SoftCard>
                ) : filteredTransactions.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={3}>
                    <Search size={26} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      No matching entries
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Try clearing your search or switching the filter pill.
                    </Text>
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {filteredTransactions.map((tx) => {
                      const meta = FINANCE_CATEGORY_MAP[tx.categoryId];
                      const catHex = meta?.colorHex ?? colors.peach;
                      const isIncome = tx.type === 'income';
                      return (
                        <Pressable
                          key={tx.id}
                          onPress={() => openEditTxModal(tx)}
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${tx.title}`}
                        >
                          <SoftCard contentStyle={styles.txCard} lipHeight={3}>
                            <View
                              style={[
                                styles.txIconBadge,
                                {
                                  backgroundColor: `${catHex}${isNight ? '26' : '18'}`,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <FinanceCategoryIcon
                                categoryId={tx.categoryId}
                                size={19}
                                color={catHex}
                              />
                            </View>

                            <View style={styles.flex}>
                              <View style={styles.txTitleRow}>
                                <Text
                                  style={[styles.txTitle, styles.txTitleShrink, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {tx.title}
                                </Text>
                                {tx.linkedDebtId || tx.linkedBillId ? (
                                  <View
                                    style={[
                                      styles.syncedPill,
                                      { backgroundColor: colors.creamMuted },
                                    ]}
                                  >
                                    <Text
                                      style={[styles.syncedPillText, { color: colors.inkSoft }]}
                                    >
                                      Synced
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text
                                style={[styles.txMeta, { color: colors.inkSoft }]}
                                numberOfLines={1}
                              >
                                {meta?.label ?? tx.categoryId} • {getAccountLabel(tx.account)} •{' '}
                                {formatDayLabel(tx.dayKey, todayDayKey)}
                              </Text>
                              {tx.note ? (
                                <Text
                                  style={[styles.txNote, { color: colors.inkMuted }]}
                                  numberOfLines={1}
                                >
                                  {tx.note}
                                </Text>
                              ) : null}
                            </View>

                            <View style={styles.txRight}>
                              <Text
                                style={[
                                  styles.txAmount,
                                  { color: isIncome ? sageInk : blushInk },
                                ]}
                              >
                                {isIncome ? '+' : '-'}
                                {formatMoney(finance.currencySymbol, tx.amount)}
                              </Text>
                              <Pressable
                                onPress={() => handleDeleteTx(tx)}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel={`Delete ${tx.title}`}
                                style={[
                                  styles.expenseDeleteBtn,
                                  { backgroundColor: colors.creamMuted },
                                ]}
                              >
                                <Trash2 size={13} color={colors.inkMuted} strokeWidth={2.3} />
                              </Pressable>
                            </View>
                          </SoftCard>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {/* SUB-TAB 2: DEDICATED SAVINGS (SEPARATE FROM EXPENSES) */}
            {financeTab === 'savings' ? (
              <View style={styles.section}>
                <SoftCard
                  tint={colors.creamCard}
                  borderColor={colors.border}
                  lipColor={colors.lipNeutral}
                  lipHeight={4}
                  contentStyle={styles.savingsHeroCard}
                >
                  <View style={styles.heroTopRow}>
                    <View style={styles.flex}>
                      <Text style={[styles.heroEyebrow, { color: colors.inkMuted }]}>
                        TOTAL SAVED
                      </Text>
                      <Text
                        style={[styles.heroBigValue, { color: colors.ink }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatMoney(finance.currencySymbol, savingsSummary.totalSaved)}
                      </Text>
                      <Text style={[styles.savingsHeroCaption, { color: colors.inkMuted }]}>
                        Set aside from your net balance — never counts as an expense
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.savingsIconBadge,
                        {
                          backgroundColor: colors.sageSoft,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <PiggyBank size={20} color={sageInk} strokeWidth={2.2} />
                    </View>
                  </View>

                  <View style={styles.heroStatsRow}>
                    <View
                      style={[
                        styles.savingsMiniPill,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.savingsMiniPillLabel, { color: colors.inkMuted }]}>
                        Net Balance
                      </Text>
                      <Text
                        style={[
                          styles.savingsMiniPillValue,
                          {
                            color:
                              financeSummary.allTimeBalance < -0.005
                                ? blushInk
                                : colors.ink,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {financeSummary.allTimeBalance < -0.005 ? '-' : ''}
                        {formatMoney(
                          finance.currencySymbol,
                          Math.abs(financeSummary.allTimeBalance),
                        )}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.savingsMiniPill,
                        {
                          backgroundColor:
                            availableAfterSavings >= 0
                              ? colors.sageSoft
                              : colors.honeySoft,
                          borderColor:
                            availableAfterSavings >= 0 ? colors.sage : colors.honey,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.savingsMiniPillLabel,
                          {
                            color: availableAfterSavings >= 0 ? sageInk : honeyInk,
                          },
                        ]}
                      >
                        Available to Save
                      </Text>
                      <Text
                        style={[
                          styles.savingsMiniPillValue,
                          {
                            color: availableAfterSavings >= 0 ? sageInk : honeyInk,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {availableAfterSavings < -0.005 ? '-' : ''}
                        {formatMoney(
                          finance.currencySymbol,
                          Math.abs(availableAfterSavings),
                        )}
                      </Text>
                    </View>
                  </View>

                  {savingsSummary.overallPct !== null ? (
                    <View
                      style={[
                        styles.budgetBarCard,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.labelRowBetween}>
                        <Text style={[styles.budgetBarTitle, { color: colors.ink }]}>
                          Overall Target{' '}
                          <Text style={{ color: sageInk }}>• {savingsSummary.overallPct}%</Text>
                        </Text>
                        <Text style={[styles.budgetBarMeta, { color: colors.inkSoft }]}>
                          {formatMoney(finance.currencySymbol, savingsSummary.totalSaved)} /{' '}
                          {formatMoney(finance.currencySymbol, savingsSummary.totalTarget)}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: colors.creamMuted },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(100, Math.max(0, savingsSummary.overallPct))}%`,
                              backgroundColor: colors.sage,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ) : null}

                  <View style={styles.heroStatsRow}>
                    <View
                      style={[
                        styles.savingsMiniPill,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.savingsMiniPillLabel, { color: colors.inkMuted }]}>
                        Deposited this mo
                      </Text>
                      <Text
                        style={[styles.savingsMiniPillValue, { color: sageInk }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        +{formatMoney(finance.currencySymbol, savingsSummary.depositedThisMonth)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.savingsMiniPill,
                        {
                          backgroundColor: colors.creamDeep,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.savingsMiniPillLabel, { color: colors.inkMuted }]}>
                        Withdrawn
                      </Text>
                      <Text
                        style={[
                          styles.savingsMiniPillValue,
                          {
                            color:
                              savingsSummary.withdrawnThisMonth > 0.005
                                ? blushInk
                                : colors.inkSoft,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatMoney(finance.currencySymbol, savingsSummary.withdrawnThisMonth)}
                      </Text>
                    </View>
                  </View>
                </SoftCard>

                <TactileButton
                  label="New Goal"
                  variant="peach"
                  size="md"
                  fullWidth
                  icon={<Plus size={18} color={colors.inkInverse} strokeWidth={2.8} />}
                  onPress={openAddSavingsGoalModal}
                />

                {savingsGoals.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <View
                      style={[
                        styles.emptyIconSmall,
                        {
                          backgroundColor: colors.sageSoft,
                          borderColor: colors.sage,
                        },
                      ]}
                    >
                      <PiggyBank size={28} color={sageInk} strokeWidth={2.1} />
                    </View>
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      Start your savings stash
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Set aside money for goals without inflating your monthly expenses. Tap a
                      starter goal below to begin:
                    </Text>
                    <View style={styles.starterGoalsWrap}>
                      {SAVINGS_STARTER_GOALS.map((starter) => (
                        <Pressable
                          key={starter.name}
                          onPress={() => handleQuickAddStarterGoal(starter)}
                          accessibilityRole="button"
                          accessibilityLabel={`Add starter goal ${starter.name}`}
                          style={[
                            styles.starterGoalChip,
                            {
                              backgroundColor: colors.creamDeep,
                              borderColor: colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.savingsColorDotSm,
                              { backgroundColor: starter.colorHex },
                            ]}
                          />
                          <Text style={[styles.starterGoalChipText, { color: colors.ink }]}>
                            {starter.name}
                          </Text>
                          <Plus size={12} color={colors.inkMuted} strokeWidth={2.6} />
                        </Pressable>
                      ))}
                    </View>
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {savingsGoals.map((goal) => {
                      const hasTarget =
                        goal.targetAmount !== null &&
                        Number.isFinite(goal.targetAmount) &&
                        goal.targetAmount > 0;
                      const pct =
                        hasTarget && goal.targetAmount
                          ? Math.min(100, Math.max(0, Math.round((goal.currentAmount / goal.targetAmount) * 100)))
                          : null;
                      const moves = goal.deposits ?? [];
                      const isExpanded = Boolean(expandedSavingsIds[goal.id]);
                      const goalColor = goal.colorHex || SAVINGS_GOAL_COLORS[0];

                      return (
                        <SoftCard key={goal.id} contentStyle={styles.savingsGoalCard} lipHeight={3}>
                          <View style={styles.savingsGoalTop}>
                            <View
                              style={[
                                styles.savingsColorDot,
                                { backgroundColor: goalColor },
                              ]}
                            />
                            <View style={styles.flex}>
                              <Text
                                style={[styles.savingsGoalTitle, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {goal.name}
                              </Text>
                              {goal.note ? (
                                <Text
                                  style={[styles.txNote, { color: colors.inkMuted }]}
                                  numberOfLines={2}
                                >
                                  {goal.note}
                                </Text>
                              ) : null}
                            </View>
                            <View style={styles.savingsHeaderActions}>
                              <Pressable
                                onPress={() => openEditSavingsGoalModal(goal)}
                                hitSlop={6}
                                accessibilityRole="button"
                                accessibilityLabel={`Edit ${goal.name}`}
                                style={[
                                  styles.savingsIconBtn,
                                  {
                                    backgroundColor: colors.creamMuted,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Pencil size={13} color={colors.inkSoft} strokeWidth={2.3} />
                              </Pressable>
                              <Pressable
                                onPress={() => handleDeleteSavingsGoal(goal)}
                                hitSlop={6}
                                accessibilityRole="button"
                                accessibilityLabel={`Delete ${goal.name}`}
                                style={[
                                  styles.savingsIconBtn,
                                  {
                                    backgroundColor: colors.creamMuted,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Trash2 size={13} color={colors.inkMuted} strokeWidth={2.3} />
                              </Pressable>
                            </View>
                          </View>

                          <View style={styles.savingsAmountBlock}>
                            <View style={styles.labelRowBetween}>
                              <View style={styles.debtAmountInline}>
                                <Text style={[styles.savingsGoalAmt, { color: colors.ink }]}>
                                  {formatMoney(finance.currencySymbol, goal.currentAmount)}
                                </Text>
                                {hasTarget && goal.targetAmount ? (
                                  <Text style={[styles.debtOfText, { color: colors.inkMuted }]}>
                                    / {formatMoney(finance.currencySymbol, goal.targetAmount)}
                                  </Text>
                                ) : null}
                              </View>
                              {pct !== null ? (
                                <Text style={[styles.tinyMeta, { color: sageInk }]}>{pct}%</Text>
                              ) : null}
                            </View>

                            {hasTarget && pct !== null ? (
                              <View
                                style={[
                                  styles.progressTrack,
                                  { backgroundColor: colors.creamMuted },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.progressFill,
                                    {
                                      width: `${Math.min(100, Math.max(goal.currentAmount > 0 ? 3 : 0, pct))}%`,
                                      backgroundColor: goalColor,
                                    },
                                  ]}
                                />
                              </View>
                            ) : null}
                          </View>

                          <View style={styles.savingsActionsRow}>
                            <Pressable
                              onPress={() => openSavingsMoveModal(goal, 'deposit')}
                              accessibilityRole="button"
                              accessibilityLabel={`Deposit to ${goal.name}`}
                              style={[
                                styles.savingsMoveBtn,
                                {
                                  backgroundColor: colors.sageSoft,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <Plus size={14} color={sageInk} strokeWidth={2.7} />
                              <Text style={[styles.savingsMoveBtnText, { color: sageInk }]}>
                                Deposit
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() => openSavingsMoveModal(goal, 'withdraw')}
                              accessibilityRole="button"
                              accessibilityLabel={`Withdraw from ${goal.name}`}
                              style={[
                                styles.savingsMoveBtn,
                                {
                                  backgroundColor: colors.creamMuted,
                                  borderColor: colors.borderStrong,
                                },
                              ]}
                            >
                              <ArrowUpRight size={14} color={colors.inkSoft} strokeWidth={2.5} />
                              <Text
                                style={[styles.savingsMoveBtnText, { color: colors.inkSoft }]}
                              >
                                Withdraw
                              </Text>
                            </Pressable>
                          </View>

                          {moves.length > 0 ? (
                            <View style={styles.savingsLogWrap}>
                              <Pressable
                                onPress={() => toggleSavingsExpanded(goal.id)}
                                accessibilityRole="button"
                                accessibilityLabel={`Toggle recent activity for ${goal.name}`}
                                style={styles.savingsLogToggle}
                              >
                                <Text style={[styles.savingsLogToggleText, { color: colors.inkMuted }]}>
                                  Recent activity ({moves.length})
                                </Text>
                                {isExpanded ? (
                                  <ChevronUp size={15} color={colors.inkMuted} strokeWidth={2.4} />
                                ) : (
                                  <ChevronDown size={15} color={colors.inkMuted} strokeWidth={2.4} />
                                )}
                              </Pressable>

                              {isExpanded ? (
                                <View
                                  style={[
                                    styles.savingsLogList,
                                    {
                                      backgroundColor: colors.creamDeep,
                                      borderColor: colors.border,
                                    },
                                  ]}
                                >
                                  {moves.slice(0, 8).map((move, idx) => {
                                    const isDeposit = move.kind === 'deposit';
                                    return (
                                      <View
                                        key={move.id}
                                        style={[
                                          styles.savingsLogRow,
                                          idx > 0 && {
                                            borderTopWidth: 1,
                                            borderTopColor: colors.border,
                                            paddingTop: 7,
                                          },
                                        ]}
                                      >
                                        <View style={styles.flex}>
                                          <Text
                                            style={[styles.savingsLogKind, { color: colors.ink }]}
                                            numberOfLines={1}
                                          >
                                            {isDeposit ? 'Deposit' : 'Withdraw'}
                                            {move.note ? ` • ${move.note}` : ''}
                                          </Text>
                                          <Text
                                            style={[styles.savingsLogDate, { color: colors.inkMuted }]}
                                          >
                                            {formatDayLabel(move.dayKey, todayDayKey)}
                                          </Text>
                                        </View>
                                        <Text
                                          style={[
                                            styles.savingsLogAmt,
                                            { color: isDeposit ? sageInk : blushInk },
                                          ]}
                                        >
                                          {isDeposit ? '+' : '-'}
                                          {formatMoney(finance.currencySymbol, move.amount)}
                                        </Text>
                                      </View>
                                    );
                                  })}
                                </View>
                              ) : null}
                            </View>
                          ) : null}
                        </SoftCard>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {/* SUB-TAB 3: PERSONAL IOUs / DEBTS */}
            {financeTab === 'debts' ? (
              <View style={styles.section}>
                <TactileButton
                  label="Add IOU"
                  variant="peach"
                  size="md"
                  fullWidth
                  icon={<Plus size={18} color={colors.inkInverse} strokeWidth={2.8} />}
                  onPress={() => openAddDebtModal(debtFilter === 'i_owe' ? 'i_owe' : 'owed_to_me')}
                />

                {/* Side-by-Side Calm Summary Cards */}
                <View style={styles.debtSummaryRow}>
                  <View style={styles.flex}>
                    <SoftCard
                      tint={colors.creamCard}
                      borderColor={colors.border}
                      lipColor={colors.lipNeutral}
                      lipHeight={4}
                      contentStyle={styles.debtSummaryCard}
                    >
                      <View style={styles.heroStatLabelRow}>
                        <ArrowDownLeft size={13} color={sageInk} strokeWidth={2.7} />
                        <Text style={[styles.debtSummaryLabel, { color: colors.inkMuted }]}>
                          OWED TO ME
                        </Text>
                      </View>
                      <Text
                        style={[styles.debtSummaryValue, { color: sageInk }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatMoney(finance.currencySymbol, debtSummary.totalOwedToMe)}
                      </Text>
                      <Text style={[styles.debtSummaryCount, { color: colors.inkMuted }]}>
                        {debtSummary.openOwedToMe.length}{' '}
                        {debtSummary.openOwedToMe.length === 1 ? 'open IOU' : 'open IOUs'}
                      </Text>
                    </SoftCard>
                  </View>

                  <View style={styles.flex}>
                    <SoftCard
                      tint={colors.creamCard}
                      borderColor={colors.border}
                      lipColor={colors.lipNeutral}
                      lipHeight={4}
                      contentStyle={styles.debtSummaryCard}
                    >
                      <View style={styles.heroStatLabelRow}>
                        <ArrowUpRight size={13} color={blushInk} strokeWidth={2.7} />
                        <Text style={[styles.debtSummaryLabel, { color: colors.inkMuted }]}>
                          I OWE
                        </Text>
                      </View>
                      <Text
                        style={[styles.debtSummaryValue, { color: blushInk }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatMoney(finance.currencySymbol, debtSummary.totalIOwe)}
                      </Text>
                      <Text style={[styles.debtSummaryCount, { color: colors.inkMuted }]}>
                        {debtSummary.openIOwe.length}{' '}
                        {debtSummary.openIOwe.length === 1 ? 'open IOU' : 'open IOUs'}
                      </Text>
                    </SoftCard>
                  </View>
                </View>

                {/* Net Debt Indicator Pill */}
                <View
                  style={[
                    styles.netDebtPill,
                    {
                      backgroundColor: colors.creamDeep,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {debtSummary.netDebt > 0.005 ? (
                    <TrendingUp size={15} color={sageInk} strokeWidth={2.5} />
                  ) : debtSummary.netDebt < -0.005 ? (
                    <TrendingDown size={15} color={blushInk} strokeWidth={2.5} />
                  ) : (
                    <CheckCircle2 size={15} color={sageInk} strokeWidth={2.5} />
                  )}
                  <Text
                    style={[
                      styles.netDebtPillText,
                      {
                        color:
                          debtSummary.netDebt > 0.005
                            ? sageInk
                            : debtSummary.netDebt < -0.005
                              ? blushInk
                              : colors.inkSoft,
                      },
                    ]}
                  >
                    {debtSummary.netDebt > 0.005
                      ? `Net: ${formatSignedMoney(finance.currencySymbol, debtSummary.netDebt)} in your favor`
                      : debtSummary.netDebt < -0.005
                        ? `Net: ${formatSignedMoney(finance.currencySymbol, debtSummary.netDebt)} net owed`
                        : 'All clear! Zero open balance.'}
                  </Text>
                </View>

                {/* Optional Linked Split Trips Banner (no double counting!) */}
                {tripSplitBalances.hasNonZero ? (
                  <Pressable
                    onPress={() => {
                      haptics.select();
                      setMode('split');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="View Split Trips"
                  >
                    <SoftCard
                      tint={colors.creamCard}
                      borderColor={colors.border}
                      lipColor={colors.lipNeutral}
                      lipHeight={3}
                      contentStyle={styles.linkedTripBanner}
                    >
                      <View
                        style={[
                          styles.linkedTripIcon,
                          { backgroundColor: colors.peachSoft },
                        ]}
                      >
                        <Users size={16} color={peachInk} strokeWidth={2.4} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={[styles.linkedTripTitle, { color: colors.ink }]}>
                          From Split Trips
                        </Text>
                        <Text
                          style={[styles.linkedTripSub, { color: colors.inkSoft }]}
                          numberOfLines={2}
                        >
                          {tripSplitBalances.entries
                            .map((entry) => {
                              const parts: string[] = [];
                              if (entry.getBack > 0.005) {
                                parts.push(
                                  `You get back +${formatMoney(entry.symbol, entry.getBack)}`,
                                );
                              }
                              if (entry.owe > 0.005) {
                                parts.push(`You owe ${formatMoney(entry.symbol, entry.owe)}`);
                              }
                              return parts.join(' / ');
                            })
                            .join(' • ')}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.viewTripsChip,
                          {
                            backgroundColor: colors.peachSoft,
                            borderColor: isNight ? colors.peachDark : colors.peach,
                          },
                        ]}
                      >
                        <Text style={[styles.viewTripsChipText, { color: peachInk }]}>
                          View
                        </Text>
                      </View>
                    </SoftCard>
                  </Pressable>
                ) : null}

                {/* Filter Pills */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.debtFilterRow}
                >
                  {(
                    [
                      { id: 'open', label: 'Open', count: openDebtCount },
                      {
                        id: 'owed_to_me',
                        label: 'Owed to Me',
                        count: debtSummary.openOwedToMe.length,
                      },
                      { id: 'i_owe', label: 'I Owe', count: debtSummary.openIOwe.length },
                      {
                        id: 'settled',
                        label: 'Settled',
                        count: debtSummary.settledDebts.length,
                      },
                    ] as const
                  ).map((f) => {
                    const active = debtFilter === f.id;
                    const activeBg =
                      f.id === 'owed_to_me'
                        ? colors.sageSoft
                        : f.id === 'i_owe'
                          ? colors.blushSoft
                          : f.id === 'settled'
                            ? colors.creamMuted
                            : colors.peachSoft;
                    const activeBorder =
                      f.id === 'owed_to_me'
                        ? colors.sage
                        : f.id === 'i_owe'
                          ? colors.blush
                          : f.id === 'settled'
                            ? colors.borderStrong
                            : isNight
                              ? colors.peachDark
                              : colors.peach;
                    const activeInk =
                      f.id === 'owed_to_me'
                        ? sageInk
                        : f.id === 'i_owe'
                          ? blushInk
                          : f.id === 'settled'
                            ? colors.ink
                            : peachInk;

                    return (
                      <Pressable
                        key={f.id}
                        onPress={() => {
                          haptics.select();
                          setDebtFilter(f.id);
                        }}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? activeBg : colors.creamCard,
                            borderColor: active ? activeBorder : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            { color: active ? activeInk : colors.inkMuted },
                          ]}
                        >
                          {f.label}
                          {f.count > 0 ? ` (${f.count})` : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {/* By Person Summary Card */}
                {debtSummary.byPerson.length > 0 && debtFilter !== 'settled' ? (
                  <>
                    <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                      BY PERSON
                    </Text>
                    <SoftCard contentStyle={styles.byPersonCard} lipHeight={3}>
                      {debtSummary.byPerson.map((person, idx) => {
                        const avatarColor = getPersonAvatarColor(person.personName);
                        const isPos = person.net > 0.005;
                        const isNeg = person.net < -0.005;
                        const netText = isPos
                          ? `owes you ${formatMoney(finance.currencySymbol, person.net)}`
                          : isNeg
                            ? `you owe ${formatMoney(finance.currencySymbol, Math.abs(person.net))}`
                            : 'even';
                        const netColor = isPos ? sageInk : isNeg ? blushInk : colors.inkMuted;
                        return (
                          <View
                            key={person.personKey}
                            style={[
                              styles.byPersonRow,
                              idx > 0 && {
                                borderTopWidth: 1,
                                borderTopColor: colors.border,
                                paddingTop: 10,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.avatarCircle,
                                { backgroundColor: avatarColor },
                              ]}
                            >
                              <Text style={styles.avatarInitials}>
                                {getInitials(person.personName)}
                              </Text>
                            </View>
                            <View style={styles.flex}>
                              <Text
                                style={[styles.byPersonName, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {person.personName}
                              </Text>
                              <Text style={[styles.byPersonMeta, { color: colors.inkMuted }]}>
                                {person.openCount}{' '}
                                {person.openCount === 1 ? 'open IOU' : 'open IOUs'}
                              </Text>
                            </View>
                            <Text style={[styles.byPersonNet, { color: netColor }]}>
                              {netText}
                            </Text>
                          </View>
                        );
                      })}
                    </SoftCard>
                  </>
                ) : null}

                {/* Debt Record Cards */}
                {filteredDebts.length > 0 ? (
                  <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                    {debtFilter === 'settled'
                      ? 'SETTLED HISTORY'
                      : debtFilter === 'owed_to_me'
                        ? 'PEOPLE WHO OWE YOU'
                        : debtFilter === 'i_owe'
                          ? 'PEOPLE YOU OWE'
                          : 'OPEN IOUs'}
                  </Text>
                ) : null}

                {filteredDebts.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <View
                      style={[
                        styles.emptyIconSmall,
                        {
                          backgroundColor: colors.peachSoft,
                          borderColor: isNight ? colors.peachDark : colors.peach,
                        },
                      ]}
                    >
                      {debtFilter === 'settled' ? (
                        <CheckCircle2 size={28} color={peachInk} strokeWidth={2.1} />
                      ) : (
                        <HandCoins size={28} color={peachInk} strokeWidth={2.1} />
                      )}
                    </View>
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      {debtFilter === 'settled'
                        ? 'No settled IOUs yet'
                        : debtFilter === 'owed_to_me'
                          ? 'Nobody owes you right now'
                          : debtFilter === 'i_owe'
                            ? 'You owe nobody right now'
                            : 'All clear! No open IOUs'}
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      {debtFilter === 'settled'
                        ? 'When you mark an IOU paid or finish partial payments, it shows up here.'
                        : 'Track personal loans, lunch splits, or borrowed cash with partial payments.'}
                    </Text>
                    {debtFilter !== 'settled' ? (
                      <TactileButton
                        label="Add First IOU"
                        variant="peach"
                        size="md"
                        fullWidth
                        icon={<Plus size={16} color={colors.inkInverse} strokeWidth={2.8} />}
                        onPress={() =>
                          openAddDebtModal(debtFilter === 'i_owe' ? 'i_owe' : 'owed_to_me')
                        }
                        style={{ marginTop: 4 }}
                      />
                    ) : null}
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {filteredDebts.map((debt) => {
                      const isOwedToMe = debt.direction === 'owed_to_me';
                      const remaining = getDebtRemaining(debt);
                      const hasPartial = !debt.settled && debt.paidAmount > 0.005;
                      const paidPct =
                        debt.amount > 0
                          ? Math.min(100, Math.round((debt.paidAmount / debt.amount) * 100))
                          : 0;
                      const avatarColor = getPersonAvatarColor(debt.personName);
                      const accentInk = isOwedToMe ? sageInk : blushInk;
                      const accentBar = isOwedToMe ? colors.sage : colors.blush;
                      const badgeBg = debt.settled
                        ? colors.creamMuted
                        : isOwedToMe
                          ? colors.sageSoft
                          : colors.blushSoft;
                      const badgeInk = debt.settled ? colors.inkSoft : accentInk;
                      const badgeLabel = debt.settled
                        ? 'Settled'
                        : isOwedToMe
                          ? 'Owes you'
                          : 'You owe';

                      const dueKey = debt.dueDayKey?.trim() || null;
                      const isOverdue = !debt.settled && dueKey !== null && dueKey < todayDayKey;
                      const isDueToday = !debt.settled && dueKey !== null && dueKey === todayDayKey;

                      return (
                        <SoftCard key={debt.id} contentStyle={styles.debtCard} lipHeight={3}>
                          <View style={styles.debtCardTop}>
                            <View
                              style={[
                                styles.avatarCircleLg,
                                { backgroundColor: avatarColor },
                              ]}
                            >
                              <Text style={styles.avatarInitialsLg}>
                                {getInitials(debt.personName)}
                              </Text>
                            </View>

                            <View style={styles.flex}>
                              <View style={styles.debtTitleRow}>
                                <Text
                                  style={[styles.debtPersonName, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {debt.personName}
                                </Text>
                                <View
                                  style={[
                                    styles.debtDirectionPill,
                                    { backgroundColor: badgeBg },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.debtDirectionPillText,
                                      { color: badgeInk },
                                    ]}
                                  >
                                    {badgeLabel}
                                  </Text>
                                </View>
                              </View>

                              <Text
                                style={[styles.debtReason, { color: colors.inkSoft }]}
                                numberOfLines={2}
                              >
                                {debt.reason || 'Personal IOU'}
                              </Text>

                              <View style={styles.debtMetaRow}>
                                <View style={styles.debtDateInline}>
                                  <Calendar size={11} color={colors.inkMuted} strokeWidth={2.3} />
                                  <Text style={[styles.debtDateText, { color: colors.inkMuted }]}>
                                    {formatDayLabel(debt.dayKey, todayDayKey)}
                                  </Text>
                                </View>

                                {debt.syncToFinance !== false ? (
                                  <View
                                    style={[
                                      styles.syncedPill,
                                      { backgroundColor: colors.creamMuted },
                                    ]}
                                  >
                                    <Text
                                      style={[styles.syncedPillText, { color: colors.inkSoft }]}
                                    >
                                      Synced
                                    </Text>
                                  </View>
                                ) : null}

                                {dueKey && !debt.settled ? (
                                  <View
                                    style={[
                                      styles.duePill,
                                      {
                                        backgroundColor: isOverdue
                                          ? colors.dangerSoft
                                          : isDueToday
                                            ? colors.honeySoft
                                            : colors.creamMuted,
                                      },
                                    ]}
                                  >
                                    <Clock
                                      size={10}
                                      color={
                                        isOverdue
                                          ? dangerInk
                                          : isDueToday
                                            ? honeyInk
                                            : colors.inkSoft
                                      }
                                      strokeWidth={2.4}
                                    />
                                    <Text
                                      style={[
                                        styles.duePillText,
                                        {
                                          color: isOverdue
                                            ? dangerInk
                                            : isDueToday
                                              ? honeyInk
                                              : colors.inkSoft,
                                        },
                                      ]}
                                    >
                                      {isOverdue
                                        ? `Overdue (${formatDayLabel(dueKey, todayDayKey)})`
                                        : isDueToday
                                          ? 'Due today'
                                          : `Due ${formatDayLabel(dueKey, todayDayKey)}`}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>

                              {debt.note ? (
                                <Text
                                  style={[styles.txNote, { color: colors.inkMuted }]}
                                  numberOfLines={2}
                                >
                                  {debt.note}
                                </Text>
                              ) : null}
                            </View>
                          </View>

                          {/* Amount & Partial Progress */}
                          <View style={styles.debtAmountBlock}>
                            <View style={styles.labelRowBetween}>
                              <View style={styles.debtAmountInline}>
                                <Text
                                  style={[
                                    styles.debtRemainingText,
                                    { color: debt.settled ? colors.inkSoft : accentInk },
                                  ]}
                                >
                                  {debt.settled
                                    ? formatMoney(finance.currencySymbol, debt.amount)
                                    : `${formatMoney(finance.currencySymbol, remaining)} left`}
                                </Text>
                                {hasPartial ? (
                                  <Text style={[styles.debtOfText, { color: colors.inkMuted }]}>
                                    of {formatMoney(finance.currencySymbol, debt.amount)}
                                  </Text>
                                ) : null}
                              </View>
                              {hasPartial ? (
                                <Text style={[styles.tinyMeta, { color: accentInk }]}>
                                  {formatMoney(finance.currencySymbol, debt.paidAmount)} paid ({paidPct}%)
                                </Text>
                              ) : debt.settled && debt.settledAt ? (
                                <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                                  Settled {formatDayLabel(debt.settledAt.slice(0, 10), todayDayKey)}
                                </Text>
                              ) : null}
                            </View>

                            {hasPartial ? (
                              <View
                                style={[
                                  styles.progressTrackThin,
                                  { backgroundColor: colors.creamMuted },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.progressFill,
                                    {
                                      width: `${Math.max(4, paidPct)}%`,
                                      backgroundColor: accentBar,
                                    },
                                  ]}
                                />
                              </View>
                            ) : null}
                          </View>

                          {/* Action Row */}
                          <View style={styles.debtActionsRow}>
                            {debt.settled ? (
                              <Pressable
                                onPress={() => handleReopenDebt(debt)}
                                accessibilityRole="button"
                                accessibilityLabel={`Reopen IOU with ${debt.personName}`}
                                style={[
                                  styles.debtActionChip,
                                  {
                                    backgroundColor: colors.creamMuted,
                                    borderColor: colors.borderStrong,
                                  },
                                ]}
                              >
                                <RotateCcw size={13} color={colors.ink} strokeWidth={2.4} />
                                <Text style={[styles.debtActionChipText, { color: colors.ink }]}>
                                  Reopen
                                </Text>
                              </Pressable>
                            ) : (
                              <>
                                <Pressable
                                  onPress={() => openPaymentModal(debt)}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Record payment for ${debt.personName}`}
                                  style={[
                                    styles.debtActionChip,
                                    {
                                      backgroundColor: colors.creamMuted,
                                      borderColor: colors.borderStrong,
                                    },
                                  ]}
                                >
                                  <Banknote size={14} color={colors.ink} strokeWidth={2.4} />
                                  <Text style={[styles.debtActionChipText, { color: colors.ink }]}>
                                    Payment
                                  </Text>
                                </Pressable>

                                <TactileButton
                                  label="Mark Paid"
                                  variant="peach"
                                  size="sm"
                                  icon={
                                    <Check
                                      size={13}
                                      color={colors.inkInverse}
                                      strokeWidth={2.8}
                                    />
                                  }
                                  onPress={() => handleMarkDebtPaid(debt)}
                                />
                              </>
                            )}
                            <View style={styles.flex} />
                            <Pressable
                              onPress={() => handleDeleteDebt(debt)}
                              accessibilityRole="button"
                              accessibilityLabel={`Delete IOU with ${debt.personName}`}
                              style={[
                                styles.removeMemberBtn,
                                {
                                  backgroundColor: colors.creamMuted,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <Trash2 size={15} color={colors.inkMuted} strokeWidth={2.3} />
                            </Pressable>
                          </View>
                        </SoftCard>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {/* SUB-TAB 4: PLAN (STATS | BUDGET | BILLS) */}
            {financeTab === 'plan' ? (
              <View style={styles.section}>
                <View
                  style={[
                    styles.segmentBar,
                    {
                      backgroundColor: colors.creamMuted,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {(
                    [
                      { id: 'categories', label: 'Stats', Icon: PieChart },
                      { id: 'budgets', label: 'Budget', Icon: SlidersHorizontal },
                      { id: 'bills', label: 'Bills', Icon: Repeat },
                    ] as { id: PlanSubTab; label: string; Icon: typeof PieChart }[]
                  ).map(({ id, label, Icon }) => {
                    const active = planSubTab === id;
                    return (
                      <Pressable
                        key={id}
                        onPress={() => {
                          haptics.select();
                          setPlanSubTab(id);
                        }}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={label}
                        style={[
                          styles.segmentItem,
                          active && {
                            backgroundColor: colors.creamCard,
                            borderColor: colors.borderStrong,
                            borderWidth: 1.5,
                          },
                        ]}
                      >
                        <Icon
                          size={14}
                          color={active ? peachInk : colors.inkMuted}
                          strokeWidth={active ? 2.4 : 2.1}
                        />
                        <Text
                          style={[
                            styles.segmentLabel,
                            { color: active ? colors.ink : colors.inkMuted },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

            {/* PLAN → STATS (ACCOUNTS + CATEGORIES) */}
            {planSubTab === 'categories' ? (
              <View style={styles.section}>
                <View style={styles.labelRowBetween}>
                  <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                    ACCOUNTS
                  </Text>
                  <Text style={[styles.miniSectionValue, { color: colors.inkSoft }]}>
                    Total:{' '}
                    <Text style={{ fontFamily: fonts.black, color: colors.ink }}>
                      {financeSummary.allTimeBalance < -0.005 ? '-' : ''}
                      {formatMoney(
                        finance.currencySymbol,
                        Math.abs(financeSummary.allTimeBalance),
                      )}
                    </Text>
                  </Text>
                </View>

                <SoftCard contentStyle={styles.accountsPanelCard} lipHeight={4}>
                  <View style={styles.accountsRow}>
                    {FINANCE_ACCOUNTS.map((acc) => {
                      const bal = financeSummary.accountBalances[acc.id];
                      const isNeg = bal < -0.005;
                      return (
                        <View
                          key={acc.id}
                          style={[
                            styles.accountCard,
                            {
                              backgroundColor: colors.creamDeep,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.accountIconWrap,
                              { backgroundColor: colors.peachSoft },
                            ]}
                          >
                            <FinanceAccountIcon
                              account={acc.id}
                              size={14}
                              color={peachInk}
                            />
                          </View>
                          <Text
                            style={[styles.accountLabel, { color: colors.inkMuted }]}
                            numberOfLines={1}
                          >
                            {acc.label}
                          </Text>
                          <Text
                            style={[
                              styles.accountBalance,
                              { color: isNeg ? blushInk : colors.ink },
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                          >
                            {isNeg ? '-' : ''}
                            {formatMoney(finance.currencySymbol, Math.abs(bal))}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </SoftCard>

                {/* Calm Total Savings Pill (clearly separate from monthly expenses) */}
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setFinanceTab('savings');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="View Savings goals"
                  style={[
                    styles.statsSavingsPill,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statsSavingsIconWrap,
                      { backgroundColor: colors.sageSoft },
                    ]}
                  >
                    <PiggyBank size={16} color={sageInk} strokeWidth={2.3} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.statsSavingsLabel, { color: colors.ink }]}>
                      Total Savings
                    </Text>
                    <Text style={[styles.statsSavingsSub, { color: colors.inkMuted }]}>
                      Separate from monthly expenses
                    </Text>
                  </View>
                  <Text style={[styles.statsSavingsValue, { color: sageInk }]}>
                    {formatMoney(finance.currencySymbol, savingsSummary.totalSaved)}
                  </Text>
                  <ChevronRight size={15} color={colors.inkMuted} strokeWidth={2.4} />
                </Pressable>

                <Text
                  style={[
                    styles.miniSectionHeading,
                    { color: colors.inkMuted, marginTop: 4 },
                  ]}
                >
                  SPENDING BREAKDOWN • {formatShortMonthFromYM(activeMonth).toUpperCase()}
                </Text>

                {expenseBreakdownSpent.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <PieChart size={28} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      No expenses to chart yet
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Add expenses in {formatShortMonthFromYM(activeMonth)} to see category shares.
                    </Text>
                  </SoftCard>
                ) : (
                  <SoftCard contentStyle={styles.breakdownCard} lipHeight={4}>
                    {expenseBreakdownSpent.map((item, idx) => {
                      const bTone =
                        item.budgetPct !== null
                          ? budgetColorForPct(item.budgetPct, colors, isNight)
                          : null;
                      return (
                        <Pressable
                          key={item.categoryId}
                          onPress={() => openCategoryBudgetModal(item.categoryId)}
                          style={[
                            styles.catBreakdownRow,
                            idx > 0 && {
                              borderTopWidth: 1,
                              borderTopColor: colors.border,
                              paddingTop: 12,
                            },
                          ]}
                        >
                          <View style={styles.catBreakdownTop}>
                            <View
                              style={[
                                styles.catMiniIcon,
                                {
                                  backgroundColor: `${item.colorHex}${isNight ? '30' : '22'}`,
                                },
                              ]}
                            >
                              <FinanceCategoryIcon
                                categoryId={item.categoryId}
                                size={15}
                                color={item.colorHex}
                              />
                            </View>
                            <View style={styles.flex}>
                              <Text
                                style={[styles.catBreakdownLabel, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {item.label}
                              </Text>
                            </View>
                            <View style={styles.catBreakdownRight}>
                              <Text style={[styles.catBreakdownAmt, { color: colors.ink }]}>
                                {formatMoney(finance.currencySymbol, item.spent)}
                              </Text>
                              <Text style={[styles.catBreakdownPct, { color: colors.inkMuted }]}>
                                {item.pctOfExpense}% of spend
                              </Text>
                            </View>
                          </View>

                          {/* Spend Share Bar */}
                          <View
                            style={[
                              styles.progressTrack,
                              { backgroundColor: colors.creamMuted },
                            ]}
                          >
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  width: `${Math.min(100, Math.max(4, item.pctOfExpense))}%`,
                                  backgroundColor: item.colorHex,
                                },
                              ]}
                            />
                          </View>

                          {/* Optional Category Budget Indicator Bar */}
                          {item.budget !== null && item.budgetPct !== null && bTone ? (
                            <View style={{ gap: 4, marginTop: 2 }}>
                              <View style={styles.labelRowBetween}>
                                <Text style={[styles.tinyMeta, { color: bTone.ink }]}>
                                  Budget: {formatMoney(finance.currencySymbol, item.spent)} /{' '}
                                  {formatMoney(finance.currencySymbol, item.budget)} ({item.budgetPct}%)
                                </Text>
                                <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                                  Tap to edit
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.progressTrackThin,
                                  { backgroundColor: colors.creamMuted },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.progressFill,
                                    {
                                      width: `${Math.min(100, Math.max(0, item.budgetPct))}%`,
                                      backgroundColor: bTone.bar,
                                    },
                                  ]}
                                />
                              </View>
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </SoftCard>
                )}

                {/* Top Income Sources */}
                {incomeBreakdown.length > 0 ? (
                  <>
                    <Text
                      style={[
                        styles.miniSectionHeading,
                        { color: colors.inkMuted, marginTop: 4 },
                      ]}
                    >
                      INCOME SOURCES • {formatShortMonthFromYM(activeMonth).toUpperCase()}
                    </Text>
                    <SoftCard contentStyle={styles.breakdownCard} lipHeight={4}>
                      {incomeBreakdown.map((item, idx) => (
                        <View
                          key={item.categoryId}
                          style={[
                            styles.catBreakdownRow,
                            idx > 0 && {
                              borderTopWidth: 1,
                              borderTopColor: colors.border,
                              paddingTop: 12,
                            },
                          ]}
                        >
                          <View style={styles.catBreakdownTop}>
                            <View
                              style={[
                                styles.catMiniIcon,
                                {
                                  backgroundColor: `${item.colorHex}${isNight ? '30' : '22'}`,
                                },
                              ]}
                            >
                              <FinanceCategoryIcon
                                categoryId={item.categoryId}
                                size={15}
                                color={item.colorHex}
                              />
                            </View>
                            <Text
                              style={[styles.catBreakdownLabel, styles.flex, { color: colors.ink }]}
                              numberOfLines={1}
                            >
                              {item.label}
                            </Text>
                            <View style={styles.catBreakdownRight}>
                              <Text style={[styles.catBreakdownAmt, { color: sageInk }]}>
                                +{formatMoney(finance.currencySymbol, item.amount)}
                              </Text>
                              <Text style={[styles.catBreakdownPct, { color: colors.inkMuted }]}>
                                {item.pct}% of income
                              </Text>
                            </View>
                          </View>
                          <View
                            style={[
                              styles.progressTrack,
                              { backgroundColor: colors.creamMuted },
                            ]}
                          >
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  width: `${Math.min(100, Math.max(4, item.pct))}%`,
                                  backgroundColor: item.colorHex,
                                },
                              ]}
                            />
                          </View>
                        </View>
                      ))}
                    </SoftCard>
                  </>
                ) : null}
              </View>
            ) : null}

            {/* PLAN → BUDGETS */}
            {planSubTab === 'budgets' ? (
              <View style={styles.section}>
                <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                  OVERALL MONTHLY BUDGET
                </Text>
                <SoftCard contentStyle={styles.overallBudgetCard} lipHeight={4}>
                  <View style={styles.inlineInputRow}>
                    <View
                      style={[
                        styles.prefixBadge,
                        { backgroundColor: colors.creamMuted, borderColor: colors.borderStrong },
                      ]}
                    >
                      <Text style={[styles.prefixBadgeText, { color: colors.ink }]}>
                        {finance.currencySymbol}
                      </Text>
                    </View>
                    <TextInput
                      ref={budgetInputRef}
                      value={inlineBudgetInput}
                      onChangeText={(txt) => setInlineBudgetInput(sanitizeAmountInput(txt))}
                      placeholder="e.g. 25000"
                      placeholderTextColor={colors.inkMuted}
                      keyboardType="decimal-pad"
                      style={[
                        styles.input,
                        styles.flex,
                        {
                          backgroundColor: colors.cream,
                          borderColor: colors.borderStrong,
                          color: colors.ink,
                        },
                      ]}
                    />
                    <TactileButton
                      label="Save"
                      size="sm"
                      variant="peach"
                      onPress={handleSaveInlineOverallBudget}
                    />
                  </View>

                  {financeSummary.budgetStatus && overallBudgetTone ? (
                    <View style={styles.budgetStatusInner}>
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: colors.creamMuted },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(100, Math.max(0, financeSummary.budgetStatus.pct))}%`,
                              backgroundColor: overallBudgetTone.bar,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.labelRowBetween}>
                        <Text style={[styles.tinyMeta, { color: overallBudgetTone.ink }]}>
                          {formatMoney(finance.currencySymbol, financeSummary.budgetStatus.spent)}{' '}
                          spent ({financeSummary.budgetStatus.pct}%) •{' '}
                          {financeSummary.budgetStatus.isOver
                            ? `Over by ${formatMoney(
                                finance.currencySymbol,
                                financeSummary.budgetStatus.spent -
                                  financeSummary.budgetStatus.budget,
                              )}`
                            : `${formatMoney(
                                finance.currencySymbol,
                                financeSummary.budgetStatus.remaining,
                              )} left`}
                        </Text>
                        <Pressable
                          onPress={() => {
                            haptics.tap();
                            setMonthlyBudget(null);
                            showToast('success', 'Monthly budget cleared');
                          }}
                          hitSlop={8}
                        >
                          <Text style={[styles.shortcutText, { color: dangerInk }]}>Clear</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                      Set an overall spending cap to track your monthly progress bar.
                    </Text>
                  )}
                </SoftCard>

                <Text
                  style={[styles.miniSectionHeading, { color: colors.inkMuted, marginTop: 4 }]}
                >
                  CATEGORY BUDGETS (TAP TO SET)
                </Text>

                <View style={styles.listGap}>
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const spent = spentByExpenseCategory.get(cat.id) ?? 0;
                    const budget = finance.categoryBudgets[cat.id] ?? null;
                    const pct = budget && budget > 0 ? Math.round((spent / budget) * 100) : null;
                    const bTone =
                      pct !== null ? budgetColorForPct(pct, colors, isNight) : null;

                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => openCategoryBudgetModal(cat.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Set budget for ${cat.label}`}
                      >
                        <SoftCard contentStyle={styles.catBudgetCard} lipHeight={3}>
                          <View style={styles.catBreakdownTop}>
                            <View
                              style={[
                                styles.catMiniIcon,
                                {
                                  backgroundColor: `${cat.colorHex}${isNight ? '30' : '22'}`,
                                },
                              ]}
                            >
                              <FinanceCategoryIcon
                                categoryId={cat.id}
                                size={16}
                                color={cat.colorHex}
                              />
                            </View>
                            <View style={styles.flex}>
                              <Text style={[styles.catBudgetLabel, { color: colors.ink }]}>
                                {cat.label}
                              </Text>
                              <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                                Spent {formatMoney(finance.currencySymbol, spent)}
                                {budget
                                  ? ` of ${formatMoney(finance.currencySymbol, budget)}`
                                  : ' • No limit'}
                              </Text>
                            </View>

                            {bTone && pct !== null ? (
                              <View
                                style={[
                                  styles.pctPill,
                                  {
                                    backgroundColor:
                                      bTone.softKey === 'danger'
                                        ? colors.dangerSoft
                                        : bTone.softKey === 'honey'
                                          ? colors.honeySoft
                                          : colors.sageSoft,
                                  },
                                ]}
                              >
                                <Text style={[styles.pctPillText, { color: bTone.ink }]}>
                                  {pct}%
                                </Text>
                              </View>
                            ) : (
                              <View
                                style={[
                                  styles.editChip,
                                  { backgroundColor: colors.creamMuted },
                                ]}
                              >
                                <Pencil size={12} color={colors.inkSoft} strokeWidth={2.4} />
                                <Text style={[styles.editChipText, { color: colors.inkSoft }]}>
                                  Set
                                </Text>
                              </View>
                            )}
                          </View>

                          {bTone && pct !== null ? (
                            <View
                              style={[
                                styles.progressTrack,
                                { backgroundColor: colors.creamMuted },
                              ]}
                            >
                              <View
                                style={[
                                  styles.progressFill,
                                  {
                                    width: `${Math.min(100, Math.max(0, pct))}%`,
                                    backgroundColor: bTone.bar,
                                  },
                                ]}
                              />
                            </View>
                          ) : null}
                        </SoftCard>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* PLAN → RECURRING BILLS */}
            {planSubTab === 'bills' ? (
              <View style={styles.section}>
                <TactileButton
                  label="Add Recurring Bill"
                  variant="peach"
                  size="md"
                  fullWidth
                  icon={<Plus size={17} color={colors.inkInverse} strokeWidth={2.8} />}
                  onPress={openAddBillModal}
                />

                {finance.recurringBills.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <Repeat size={28} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      No recurring bills saved
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Save rent, Wi-Fi, mobile plans, or subscriptions to log them in one tap each month.
                    </Text>
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {finance.recurringBills.map((bill) => {
                      const meta = FINANCE_CATEGORY_MAP[bill.categoryId];
                      const catHex = meta?.colorHex ?? colors.peach;
                      const isLogged = bill.lastLoggedMonth === activeMonth;
                      const isIncome = bill.type === 'income';
                      return (
                        <SoftCard key={bill.id} contentStyle={styles.billCard} lipHeight={3}>
                          <View style={styles.catBreakdownTop}>
                            <View
                              style={[
                                styles.txIconBadge,
                                {
                                  backgroundColor: `${catHex}${isNight ? '26' : '18'}`,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <FinanceCategoryIcon
                                categoryId={bill.categoryId}
                                size={18}
                                color={catHex}
                              />
                            </View>

                            <View style={styles.flex}>
                              <Text
                                style={[styles.txTitle, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {bill.title}
                              </Text>
                              <Text
                                style={[styles.txMeta, { color: colors.inkSoft }]}
                                numberOfLines={1}
                              >
                                Due day {bill.dueDayOfMonth} • {meta?.label ?? bill.categoryId} •{' '}
                                {getAccountLabel(bill.account)}
                              </Text>
                            </View>

                            <Text
                              style={[
                                styles.txAmount,
                                { color: isIncome ? sageInk : blushInk },
                              ]}
                            >
                              {isIncome ? '+' : '-'}
                              {formatMoney(finance.currencySymbol, bill.amount)}
                            </Text>
                          </View>

                          <View style={styles.billActionsRow}>
                            {isLogged ? (
                              <View
                                style={[
                                  styles.loggedPill,
                                  {
                                    backgroundColor: colors.sageSoft,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Check size={13} color={sageInk} strokeWidth={2.8} />
                                <Text style={[styles.loggedPillText, { color: sageInk }]}>
                                  Synced for {formatShortMonthFromYM(activeMonth)}
                                </Text>
                              </View>
                            ) : (
                              <>
                                <TactileButton
                                  label="Log now"
                                  variant="peach"
                                  size="sm"
                                  onPress={() => handleLogBill(bill)}
                                />
                                <Text
                                  style={[styles.billSyncHint, { color: colors.inkMuted }]}
                                  numberOfLines={1}
                                >
                                  Auto-logs on day {bill.dueDayOfMonth}
                                </Text>
                              </>
                            )}
                            <View style={styles.flex} />
                            <Pressable
                              onPress={() => handleDeleteBill(bill)}
                              accessibilityRole="button"
                              accessibilityLabel={`Delete ${bill.title}`}
                              style={[
                                styles.removeMemberBtn,
                                {
                                  backgroundColor: colors.creamMuted,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <Trash2 size={15} color={colors.inkMuted} strokeWidth={2.3} />
                            </Pressable>
                          </View>
                        </SoftCard>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
              </View>
            ) : null}
          </>
        ) : (
          /* ================================================================= */
          /* MODE 2: SPLIT WITH FRIENDS & TRIPS (100% preserved!)              */
          /* ================================================================= */
          <>
            {!activeTrip || !report ? (
              <View style={styles.emptyWrap}>
                <SoftCard contentStyle={styles.emptyCard} lipHeight={5}>
                  <View
                    style={[
                      styles.emptyIconCircle,
                      {
                        backgroundColor: colors.peachSoft,
                        borderColor: colors.peach,
                      },
                    ]}
                  >
                    <Users size={40} color={peachInk} strokeWidth={2} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                    No trips yet
                  </Text>
                  <Text style={[styles.emptyBody, { color: colors.inkSoft }]}>
                    Track trip costs, meals, stays &amp; settle up with zero confusion.
                  </Text>
                  <TactileButton
                    label="Create First Trip"
                    variant="peach"
                    size="lg"
                    fullWidth
                    icon={<Sparkles size={18} color={colors.inkInverse} strokeWidth={2.3} />}
                    onPress={openCreateTripModal}
                  />
                </SoftCard>
              </View>
            ) : (
              <>
                {/* Trip Dropdown Switcher + Quick Share / Delete */}
                <View style={styles.selectorRow}>
                  <Pressable
                    onPress={() => {
                      haptics.select();
                      setTripSearch('');
                      setShowTripPicker(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Switch trip. Active trip ${activeTrip.name}`}
                    style={[
                      styles.tripDropdownBtn,
                      styles.flex,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View style={styles.tripDropdownTextCol}>
                      <Text
                        style={[styles.tripDropdownTitle, { color: colors.ink }]}
                        numberOfLines={1}
                      >
                        {activeTrip.name}
                      </Text>
                      <Text
                        style={[styles.tripDropdownMeta, { color: colors.inkMuted }]}
                        numberOfLines={1}
                      >
                        {activeTrip.members.length}{' '}
                        {activeTrip.members.length === 1 ? 'member' : 'members'} •{' '}
                        {activeTrip.currencySymbol}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.tripCountPill,
                        { backgroundColor: colors.creamMuted },
                      ]}
                    >
                      <Text style={[styles.tripCountPillText, { color: colors.inkSoft }]}>
                        {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
                      </Text>
                    </View>

                    <ChevronDown size={17} color={colors.inkSoft} strokeWidth={2.4} />
                  </Pressable>

                  <View style={styles.selectorActions}>
                    <Pressable
                      onPress={handleShareTrip}
                      accessibilityRole="button"
                      accessibilityLabel="Share trip summary"
                      style={[
                        styles.iconActionBtn,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Share2 size={16} color={colors.inkSoft} strokeWidth={2.3} />
                    </Pressable>
                    <Pressable
                      onPress={handleDeleteTrip}
                      accessibilityRole="button"
                      accessibilityLabel="Delete trip"
                      style={[
                        styles.iconActionBtn,
                        {
                          backgroundColor: colors.dangerSoft,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Trash2 size={16} color={dangerInk} strokeWidth={2.3} />
                    </Pressable>
                  </View>
                </View>

                {/* Active Trip Overview Card */}
                <SoftCard
                  tint={colors.peachTint}
                  borderColor={colors.peach}
                  lipColor={colors.peachDark}
                  lipHeight={5}
                  contentStyle={styles.overviewCard}
                >
                  <View style={styles.overviewHeader}>
                    <View style={styles.flex}>
                      <Text
                        style={[styles.overviewTitle, { color: colors.ink }]}
                        numberOfLines={2}
                      >
                        {activeTrip.name}
                      </Text>
                      <Text style={[styles.overviewMeta, { color: colors.inkSoft }]}>
                        {activeTrip.members.length}{' '}
                        {activeTrip.members.length === 1 ? 'member' : 'members'} •{' '}
                        {activeTrip.expenses.length}{' '}
                        {activeTrip.expenses.length === 1 ? 'expense' : 'expenses'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.currencyBadge,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.currencyBadgeText, { color: peachInk }]}>
                        {activeTrip.currencySymbol}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.statsRow}>
                    <View
                      style={[
                        styles.statBox,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.statLabel, { color: colors.inkMuted }]}>
                        TOTAL SPENT
                      </Text>
                      <Text
                        style={[styles.statValue, { color: colors.ink }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatMoney(activeTrip.currencySymbol, report.totalSpent)}
                      </Text>
                    </View>

                    {myNetMeta ? (
                      <View
                        style={[
                          styles.statBox,
                          {
                            backgroundColor: myNetMeta.bg,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.statLabel, { color: myNetMeta.color }]}>
                          {myNetMeta.label.toUpperCase()}
                        </Text>
                        <Text
                          style={[styles.statValue, { color: myNetMeta.color }]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                        >
                          {myNetMeta.value}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.avatarsRow}
                  >
                    {activeTrip.members.map((m) => (
                      <View
                        key={m.id}
                        style={[
                          styles.avatarChip,
                          {
                            backgroundColor: colors.creamCard,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View style={[styles.avatarCircle, { backgroundColor: m.colorHex }]}>
                          <Text style={styles.avatarInitials}>{getInitials(m.name)}</Text>
                        </View>
                        <Text style={[styles.avatarName, { color: colors.ink }]} numberOfLines={1}>
                          {m.name}
                        </Text>
                      </View>
                    ))}
                    <Pressable
                      onPress={handleQuickAddFriend}
                      style={[
                        styles.addFriendChip,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.peach,
                        },
                      ]}
                    >
                      <UserPlus size={14} color={peachInk} strokeWidth={2.5} />
                      <Text style={[styles.addFriendChipText, { color: peachInk }]}>
                        + Friend
                      </Text>
                    </Pressable>
                  </ScrollView>
                </SoftCard>

                {/* 3-Way Segmented Pill Switcher */}
                <View
                  style={[
                    styles.segmentBar,
                    {
                      backgroundColor: colors.creamMuted,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {(
                    [
                      { id: 'expenses', label: 'Expenses', count: activeTrip.expenses.length },
                      { id: 'balances', label: 'Balances', count: report.transfers.length },
                      { id: 'members', label: 'Members', count: activeTrip.members.length },
                    ] as const
                  ).map((tab) => {
                    const active = subTab === tab.id;
                    return (
                      <Pressable
                        key={tab.id}
                        onPress={() => {
                          haptics.select();
                          setSubTab(tab.id);
                        }}
                        style={[
                          styles.segmentItem,
                          active && {
                            backgroundColor: colors.creamCard,
                            borderColor: colors.borderStrong,
                            borderWidth: 1.5,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentLabel,
                            { color: active ? colors.ink : colors.inkMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {tab.label}
                        </Text>
                        {tab.count > 0 ? (
                          <View
                            style={[
                              styles.segmentCount,
                              {
                                backgroundColor: active ? colors.peachSoft : colors.creamDeep,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.segmentCountText,
                                { color: active ? peachInk : colors.inkMuted },
                              ]}
                            >
                              {tab.count}
                            </Text>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                {/* SPLIT SUB-TAB 1: EXPENSES */}
                {subTab === 'expenses' ? (
                  <View style={styles.section}>
                    <TactileButton
                      label="Add Expense"
                      variant="peach"
                      size="md"
                      fullWidth
                      icon={<Plus size={18} color={colors.inkInverse} strokeWidth={2.8} />}
                      onPress={openAddExpenseModal}
                    />

                    {sortedExpenses.length === 0 ? (
                      <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                        <Receipt size={30} color={colors.inkMuted} strokeWidth={2} />
                        <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                          No expenses recorded yet
                        </Text>
                        <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                          Tap &quot;Add Expense&quot; to log dinner, cab rides, stays or tickets.
                        </Text>
                      </SoftCard>
                    ) : (
                      <View style={styles.listGap}>
                        {sortedExpenses.map((exp) => {
                          const cat = categoryPalette[exp.category] ?? categoryPalette.other;
                          const payer = memberById.get(exp.paidById)?.name ?? 'Unknown';
                          const splitCount = exp.participantIds.length;
                          const splitLabel = exp.splitMode === 'exact' ? 'exact' : 'equal';
                          return (
                            <SoftCard
                              key={exp.id}
                              contentStyle={styles.expenseCard}
                              lipHeight={4}
                            >
                              <View
                                style={[
                                  styles.expenseIcon,
                                  {
                                    backgroundColor: cat.bg,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <CategoryIcon category={exp.category} size={20} color={cat.fg} />
                              </View>

                              <View style={styles.flex}>
                                <Text
                                  style={[styles.expenseTitle, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {exp.title}
                                </Text>
                                <Text
                                  style={[styles.expenseMeta, { color: colors.inkSoft }]}
                                  numberOfLines={1}
                                >
                                  Paid by {payer} • Split {splitCount}{' '}
                                  {splitCount === 1 ? 'way' : 'ways'} ({splitLabel})
                                </Text>
                                <Text style={[styles.expenseDate, { color: colors.inkMuted }]}>
                                  {formatDayLabel(exp.dayKey, todayDayKey)}
                                  {exp.note ? ` • ${exp.note}` : ''}
                                </Text>
                              </View>

                              <View style={styles.expenseRight}>
                                <Text style={[styles.expenseAmount, { color: colors.ink }]}>
                                  {formatMoney(activeTrip.currencySymbol, exp.amount)}
                                </Text>
                                <Pressable
                                  onPress={() => handleDeleteExpense(exp.id, exp.title)}
                                  hitSlop={8}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Delete ${exp.title}`}
                                  style={[
                                    styles.expenseDeleteBtn,
                                    { backgroundColor: colors.dangerSoft },
                                  ]}
                                >
                                  <Trash2 size={13} color={dangerInk} strokeWidth={2.3} />
                                </Pressable>
                              </View>
                            </SoftCard>
                          );
                        })}
                      </View>
                    )}

                    {sortedSettlements.length > 0 ? (
                      <View style={styles.settlementsWrap}>
                        <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                          RECORDED SETTLEMENTS
                        </Text>
                        <View style={styles.settlementList}>
                          {sortedSettlements.map((s) => {
                            const fromName = memberById.get(s.fromId)?.name ?? 'Someone';
                            const toName = memberById.get(s.toId)?.name ?? 'Someone';
                            return (
                              <View
                                key={s.id}
                                style={[
                                  styles.settlementRow,
                                  {
                                    backgroundColor: colors.sageSoft,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <CheckCircle2 size={15} color={sageInk} strokeWidth={2.4} />
                                <Text
                                  style={[styles.settlementText, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {fromName} paid {toName}{' '}
                                  <Text style={{ fontFamily: fonts.black, color: sageInk }}>
                                    {formatMoney(activeTrip.currencySymbol, s.amount)}
                                  </Text>{' '}
                                  • Settled
                                </Text>
                                <Text style={[styles.settlementDate, { color: colors.inkMuted }]}>
                                  {formatDayLabel(s.dayKey, todayDayKey)}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {/* SPLIT SUB-TAB 2: BALANCES */}
                {subTab === 'balances' ? (
                  <View style={styles.section}>
                    <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                      WHO OWES WHOM
                    </Text>

                    {report.transfers.length === 0 ? (
                      <SoftCard
                        tint={colors.sageSoft}
                        borderColor={colors.sage}
                        lipColor={colors.sageDark}
                        contentStyle={styles.settledCard}
                      >
                        <View
                          style={[
                            styles.settledIconCircle,
                            { backgroundColor: colors.creamCard },
                          ]}
                        >
                          <CheckCircle2 size={32} color={sageInk} strokeWidth={2.4} />
                        </View>
                        <Text style={[styles.settledTitle, { color: colors.ink }]}>
                          All settled up!
                        </Text>
                        <Text style={[styles.settledBody, { color: colors.inkSoft }]}>
                          Everyone is square on {activeTrip.name}. Zero transfers needed.
                        </Text>
                      </SoftCard>
                    ) : (
                      <View style={styles.listGap}>
                        {report.transfers.map((tr) => (
                          <SoftCard
                            key={`${tr.fromId}-${tr.toId}`}
                            contentStyle={styles.transferCard}
                            lipHeight={4}
                          >
                            <View style={styles.transferTop}>
                              <View
                                style={[
                                  styles.transferPill,
                                  { backgroundColor: colors.blushSoft },
                                ]}
                              >
                                <Text
                                  style={[styles.transferName, { color: blushInk }]}
                                  numberOfLines={1}
                                >
                                  {tr.fromName}
                                </Text>
                              </View>
                              <View style={styles.transferArrowWrap}>
                                <Text style={[styles.owesLabel, { color: colors.inkMuted }]}>
                                  owes
                                </Text>
                                <ArrowRight size={14} color={colors.inkMuted} strokeWidth={2.5} />
                              </View>
                              <View
                                style={[
                                  styles.transferPill,
                                  { backgroundColor: colors.sageSoft },
                                ]}
                              >
                                <Text
                                  style={[styles.transferName, { color: sageInk }]}
                                  numberOfLines={1}
                                >
                                  {tr.toName}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.transferBottom}>
                              <Text style={[styles.transferAmount, { color: colors.ink }]}>
                                {formatMoney(activeTrip.currencySymbol, tr.amount)}
                              </Text>
                              <TactileButton
                                label="Settle Up"
                                variant="sage"
                                size="sm"
                                icon={<Check size={14} color={colors.inkInverse} strokeWidth={2.8} />}
                                onPress={() =>
                                  handleSettleUp(
                                    tr.fromId,
                                    tr.fromName,
                                    tr.toId,
                                    tr.toName,
                                    tr.amount,
                                  )
                                }
                              />
                            </View>
                          </SoftCard>
                        ))}
                      </View>
                    )}

                    <Text
                      style={[
                        styles.miniSectionHeading,
                        { color: colors.inkMuted, marginTop: 6 },
                      ]}
                    >
                      MEMBER BREAKDOWN
                    </Text>
                    <SoftCard contentStyle={styles.breakdownCard} lipHeight={4}>
                      {report.memberSummaries.map((m, idx) => {
                        const isPositive = m.net > 0.009;
                        const isNegative = m.net < -0.009;
                        const netColor = isPositive
                          ? sageInk
                          : isNegative
                            ? blushInk
                            : colors.inkMuted;
                        const netLabel = isPositive
                          ? `+${formatMoney(activeTrip.currencySymbol, m.net)}`
                          : isNegative
                            ? `-${formatMoney(activeTrip.currencySymbol, m.net)}`
                            : 'Settled';

                        return (
                          <View
                            key={m.memberId}
                            style={[
                              styles.breakdownRow,
                              idx > 0 && {
                                borderTopWidth: 1,
                                borderTopColor: colors.border,
                                paddingTop: 12,
                              },
                            ]}
                          >
                            <View style={[styles.avatarCircleLg, { backgroundColor: m.colorHex }]}>
                              <Text style={styles.avatarInitialsLg}>{getInitials(m.name)}</Text>
                            </View>
                            <View style={styles.flex}>
                              <View style={styles.nameBadgeRow}>
                                <Text
                                  style={[styles.breakdownName, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {m.name}
                                </Text>
                                {m.isMe ? (
                                  <View
                                    style={[
                                      styles.youBadge,
                                      { backgroundColor: colors.peachSoft },
                                    ]}
                                  >
                                    <Text style={[styles.youBadgeText, { color: peachInk }]}>
                                      You
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={[styles.breakdownMeta, { color: colors.inkMuted }]}>
                                Paid {formatMoney(activeTrip.currencySymbol, m.paid)} • Share{' '}
                                {formatMoney(activeTrip.currencySymbol, m.share)}
                              </Text>
                            </View>
                            <Text style={[styles.breakdownNet, { color: netColor }]}>
                              {netLabel}
                            </Text>
                          </View>
                        );
                      })}
                    </SoftCard>

                    <TactileButton
                      label="Share Summary"
                      variant="sky"
                      size="md"
                      fullWidth
                      icon={<Share2 size={17} color={colors.inkInverse} strokeWidth={2.4} />}
                      onPress={handleShareTrip}
                    />
                  </View>
                ) : null}

                {/* SPLIT SUB-TAB 3: MEMBERS */}
                {subTab === 'members' ? (
                  <View style={styles.section}>
                    <SoftCard contentStyle={styles.addMemberCard} lipHeight={4}>
                      <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                        ADD A FRIEND
                      </Text>
                      <View style={styles.inlineInputRow}>
                        <TextInput
                          ref={memberInputRef}
                          value={newMemberName}
                          onChangeText={(txt) => {
                            setNewMemberName(txt);
                            if (memberError) setMemberError(null);
                          }}
                          placeholder="Friend name..."
                          placeholderTextColor={colors.inkMuted}
                          returnKeyType="done"
                          onSubmitEditing={handleAddMember}
                          style={[
                            styles.input,
                            styles.flex,
                            {
                              backgroundColor: colors.cream,
                              borderColor: colors.borderStrong,
                              color: colors.ink,
                            },
                          ]}
                        />
                        <TactileButton
                          label="Add"
                          variant="peach"
                          size="sm"
                          icon={<Plus size={15} color={colors.inkInverse} strokeWidth={2.8} />}
                          onPress={handleAddMember}
                        />
                      </View>
                      {memberError ? (
                        <View
                          style={[
                            styles.inlineError,
                            { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                          ]}
                        >
                          <AlertCircle size={14} color={dangerInk} strokeWidth={2.4} />
                          <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                            {memberError}
                          </Text>
                        </View>
                      ) : null}
                    </SoftCard>

                    <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                      TRIP MEMBERS ({activeTrip.members.length})
                    </Text>

                    <View style={styles.listGap}>
                      {report.memberSummaries.map((m) => {
                        const isPositive = m.net > 0.009;
                        const isNegative = m.net < -0.009;
                        const netColor = isPositive
                          ? sageInk
                          : isNegative
                            ? blushInk
                            : colors.inkMuted;
                        const netLabel = isPositive
                          ? `+${formatMoney(activeTrip.currencySymbol, m.net)}`
                          : isNegative
                            ? `-${formatMoney(activeTrip.currencySymbol, m.net)}`
                            : 'Settled';

                        return (
                          <SoftCard
                            key={m.memberId}
                            contentStyle={styles.memberCard}
                            lipHeight={4}
                          >
                            <View style={[styles.avatarCircleLg, { backgroundColor: m.colorHex }]}>
                              <Text style={styles.avatarInitialsLg}>{getInitials(m.name)}</Text>
                            </View>
                            <View style={styles.flex}>
                              <View style={styles.nameBadgeRow}>
                                <Text
                                  style={[styles.memberName, { color: colors.ink }]}
                                  numberOfLines={1}
                                >
                                  {m.name}
                                </Text>
                                {m.isMe ? (
                                  <View
                                    style={[
                                      styles.youBadge,
                                      { backgroundColor: colors.peachSoft },
                                    ]}
                                  >
                                    <Text style={[styles.youBadgeText, { color: peachInk }]}>
                                      You
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={[styles.breakdownMeta, { color: colors.inkMuted }]}>
                                Paid {formatMoney(activeTrip.currencySymbol, m.paid)} • Share{' '}
                                {formatMoney(activeTrip.currencySymbol, m.share)}
                              </Text>
                              <Text style={[styles.memberNetSmall, { color: netColor }]}>
                                Net: {netLabel}
                              </Text>
                            </View>
                            {!m.isMe ? (
                              <Pressable
                                onPress={() => handleRemoveMember(m.memberId, m.name)}
                                accessibilityRole="button"
                                accessibilityLabel={`Remove ${m.name}`}
                                style={[
                                  styles.removeMemberBtn,
                                  {
                                    backgroundColor: colors.dangerSoft,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Trash2 size={15} color={dangerInk} strokeWidth={2.3} />
                              </Pressable>
                            ) : null}
                          </SoftCard>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* =================================================================== */}
      {/* FINANCE MODALS                                                      */}
      {/* =================================================================== */}

      {/* ADD / EDIT TRANSACTION MODAL */}
      <Modal
        visible={showTxModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTxModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.modalDismissLayer} onPress={() => setShowTxModal(false)} />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingTx ? 'Edit Entry' : 'New Entry'} ({finance.currencySymbol})
              </Text>
              <Pressable
                onPress={() => setShowTxModal(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              {txError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>{txError}</Text>
                </View>
              ) : null}

              {/* Expense | Income Toggle */}
              <View
                style={[
                  styles.splitToggle,
                  { backgroundColor: colors.creamMuted, borderColor: colors.border },
                ]}
              >
                {(['expense', 'income'] as const).map((t) => {
                  const active = txType === t;
                  const activeInk = t === 'income' ? sageInk : blushInk;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => handleSwitchTxType(t)}
                      style={[
                        styles.splitToggleBtn,
                        styles.toggleIconRow,
                        active && {
                          backgroundColor: colors.creamCard,
                          borderColor: t === 'income' ? colors.sage : colors.blush,
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      {t === 'income' ? (
                        <TrendingUp
                          size={14}
                          color={active ? activeInk : colors.inkMuted}
                          strokeWidth={2.5}
                        />
                      ) : (
                        <TrendingDown
                          size={14}
                          color={active ? activeInk : colors.inkMuted}
                          strokeWidth={2.5}
                        />
                      )}
                      <Text
                        style={[
                          styles.splitToggleText,
                          { color: active ? activeInk : colors.inkMuted },
                        ]}
                      >
                        {t === 'expense' ? 'Expense' : 'Income'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Amount */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Amount ({finance.currencySymbol})
                </Text>
                <TextInput
                  value={txAmount}
                  onChangeText={(txt) => {
                    setTxAmount(sanitizeAmountInput(txt));
                    if (txError) setTxError(null);
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: txType === 'income' ? sageInk : blushInk,
                    },
                  ]}
                />
              </View>

              {/* Title */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Title</Text>
                <TextInput
                  value={txTitle}
                  onChangeText={(txt) => {
                    setTxTitle(txt);
                    if (txError) setTxError(null);
                  }}
                  placeholder={
                    txType === 'income' ? 'e.g. Monthly Salary' : 'e.g. Coffee & Snacks'
                  }
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {/* Category Chips */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Category</Text>
                <View style={styles.wrapRow}>
                  {txModalCategories.map((cat) => {
                    const active = txCategoryId === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => {
                          haptics.select();
                          setTxCategoryId(cat.id);
                        }}
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: active
                              ? `${cat.colorHex}${isNight ? '35' : '28'}`
                              : colors.creamCard,
                            borderColor: active ? cat.colorHex : colors.borderStrong,
                          },
                        ]}
                      >
                        <FinanceCategoryIcon
                          categoryId={cat.id}
                          size={14}
                          color={active ? cat.colorHex : colors.inkMuted}
                        />
                        <Text
                          style={[
                            styles.catPillText,
                            { color: active ? colors.ink : colors.inkSoft },
                          ]}
                        >
                          {cat.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Account */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Account</Text>
                <View style={styles.accountsPickerRow}>
                  {FINANCE_ACCOUNTS.map((acc) => {
                    const active = txAccount === acc.id;
                    return (
                      <Pressable
                        key={acc.id}
                        onPress={() => {
                          haptics.select();
                          setTxAccount(acc.id);
                        }}
                        style={[
                          styles.accountPickerChip,
                          {
                            backgroundColor: active ? colors.peachSoft : colors.creamCard,
                            borderColor: active
                              ? isNight
                                ? colors.peachDark
                                : colors.peach
                              : colors.borderStrong,
                          },
                        ]}
                      >
                        <FinanceAccountIcon
                          account={acc.id}
                          size={14}
                          color={active ? peachInk : colors.inkMuted}
                        />
                        <Text
                          style={[
                            styles.catPillText,
                            { color: active ? peachInk : colors.inkSoft },
                          ]}
                          numberOfLines={1}
                        >
                          {acc.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Date */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelRowBetween}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Date (YYYY-MM-DD)
                  </Text>
                  <View style={styles.dateQuickRow}>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setTxDate(todayDayKey);
                        setTxError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            txDate === todayDayKey ? colors.peachSoft : colors.creamMuted,
                          borderColor:
                            txDate === todayDayKey ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          { color: txDate === todayDayKey ? peachInk : colors.inkSoft },
                        ]}
                      >
                        Today
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setTxDate(yesterdayDayKey);
                        setTxError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            txDate === yesterdayDayKey ? colors.peachSoft : colors.creamMuted,
                          borderColor:
                            txDate === yesterdayDayKey ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          { color: txDate === yesterdayDayKey ? peachInk : colors.inkSoft },
                        ]}
                      >
                        Yesterday
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <TextInput
                  value={txDate}
                  onChangeText={(txt) => {
                    setTxDate(txt.replace(/[^0-9-]/g, '').slice(0, 10));
                    if (txError) setTxError(null);
                  }}
                  placeholder="2027-01-01"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                />
              </View>

              {/* Optional Note */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Note (optional)
                </Text>
                <TextInput
                  value={txNote}
                  onChangeText={setTxNote}
                  placeholder="Add a memo..."
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.modalActionsRow}>
                {editingTx ? (
                  <Pressable
                    onPress={() => handleDeleteTx(editingTx, true)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete entry"
                    style={[
                      styles.modalDeleteBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <Trash2 size={18} color={dangerInk} strokeWidth={2.4} />
                  </Pressable>
                ) : null}
                <TactileButton
                  label={editingTx ? 'Update Entry' : 'Save Entry'}
                  variant="peach"
                  size="lg"
                  style={styles.flex}
                  onPress={handleSaveTransaction}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD IOU / DEBT MODAL */}
      <Modal
        visible={showDebtModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDebtModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.modalDismissLayer} onPress={() => setShowDebtModal(false)} />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                New IOU ({finance.currencySymbol})
              </Text>
              <Pressable
                onPress={() => setShowDebtModal(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              {debtError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>{debtError}</Text>
                </View>
              ) : null}

              {/* Direction Toggle: They Owe Me | I Owe Them */}
              <View
                style={[
                  styles.splitToggle,
                  { backgroundColor: colors.creamMuted, borderColor: colors.border },
                ]}
              >
                {(['owed_to_me', 'i_owe'] as const).map((dir) => {
                  const active = debtDirection === dir;
                  const activeInk = dir === 'owed_to_me' ? sageInk : blushInk;
                  return (
                    <Pressable
                      key={dir}
                      onPress={() => {
                        haptics.select();
                        setDebtDirection(dir);
                        if (debtError) setDebtError(null);
                      }}
                      style={[
                        styles.splitToggleBtn,
                        styles.toggleIconRow,
                        active && {
                          backgroundColor: colors.creamCard,
                          borderColor: dir === 'owed_to_me' ? colors.sage : colors.blush,
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      {dir === 'owed_to_me' ? (
                        <ArrowDownLeft
                          size={14}
                          color={active ? activeInk : colors.inkMuted}
                          strokeWidth={2.6}
                        />
                      ) : (
                        <ArrowUpRight
                          size={14}
                          color={active ? activeInk : colors.inkMuted}
                          strokeWidth={2.6}
                        />
                      )}
                      <Text
                        style={[
                          styles.splitToggleText,
                          { color: active ? activeInk : colors.inkMuted },
                        ]}
                      >
                        {dir === 'owed_to_me' ? 'They Owe Me' : 'I Owe Them'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Person Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Person Name</Text>
                <TextInput
                  value={debtPersonName}
                  onChangeText={(txt) => {
                    setDebtPersonName(txt);
                    if (debtError) setDebtError(null);
                  }}
                  placeholder="e.g. Ayesha, Rahul, Sam"
                  placeholderTextColor={colors.inkMuted}
                  returnKeyType="next"
                  onSubmitEditing={() => debtAmountInputRef.current?.focus()}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {/* Amount */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Amount ({finance.currencySymbol})
                </Text>
                <TextInput
                  ref={debtAmountInputRef}
                  value={debtAmount}
                  onChangeText={(txt) => {
                    setDebtAmount(sanitizeAmountInput(txt));
                    if (debtError) setDebtError(null);
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: debtDirection === 'owed_to_me' ? sageInk : blushInk,
                    },
                  ]}
                />
              </View>

              {/* Reason */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Reason</Text>
                <TextInput
                  value={debtReason}
                  onChangeText={setDebtReason}
                  placeholder="e.g. Lunch, Loan, Tickets"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {/* Date */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelRowBetween}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Date (YYYY-MM-DD)
                  </Text>
                  <View style={styles.dateQuickRow}>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setDebtDate(todayDayKey);
                        if (debtError) setDebtError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            debtDate === todayDayKey ? colors.peachSoft : colors.creamMuted,
                          borderColor:
                            debtDate === todayDayKey ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          { color: debtDate === todayDayKey ? peachInk : colors.inkSoft },
                        ]}
                      >
                        Today
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setDebtDate(yesterdayDayKey);
                        if (debtError) setDebtError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            debtDate === yesterdayDayKey ? colors.peachSoft : colors.creamMuted,
                          borderColor:
                            debtDate === yesterdayDayKey ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          { color: debtDate === yesterdayDayKey ? peachInk : colors.inkSoft },
                        ]}
                      >
                        Yesterday
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <TextInput
                  value={debtDate}
                  onChangeText={(txt) => {
                    setDebtDate(txt.replace(/[^0-9-]/g, '').slice(0, 10));
                    if (debtError) setDebtError(null);
                  }}
                  placeholder={todayDayKey}
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                />
              </View>

              {/* Optional Due Date */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelRowBetween}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Due Date (optional)
                  </Text>
                  <View style={styles.dateQuickRow}>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setDebtDueDate(shiftDayKey(todayDayKey, 7));
                        if (debtError) setDebtError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor: colors.creamMuted,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.dateQuickText, { color: colors.inkSoft }]}>+7d</Text>
                    </Pressable>
                    {debtDueDate ? (
                      <Pressable
                        onPress={() => {
                          haptics.select();
                          setDebtDueDate('');
                          if (debtError) setDebtError(null);
                        }}
                        style={[
                          styles.dateQuickChip,
                          {
                            backgroundColor: colors.dangerSoft,
                            borderColor: colors.danger,
                          },
                        ]}
                      >
                        <Text style={[styles.dateQuickText, { color: dangerInk }]}>Clear</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <TextInput
                  value={debtDueDate}
                  onChangeText={(txt) => {
                    setDebtDueDate(txt.replace(/[^0-9-]/g, '').slice(0, 10));
                    if (debtError) setDebtError(null);
                  }}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                />
              </View>

              {/* Optional Note */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Note (optional)
                </Text>
                <TextInput
                  value={debtNote}
                  onChangeText={setDebtNote}
                  placeholder="e.g. Paid via UPI, return after payday"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {/* Sync with Finance Cashflow */}
              <View
                style={[
                  styles.syncToggleCard,
                  {
                    backgroundColor: colors.creamCard,
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                <View style={styles.syncToggleRow}>
                  <View style={styles.flex}>
                    <Text style={[styles.syncToggleTitle, { color: colors.ink }]}>
                      Sync with Finance cashflow
                    </Text>
                    <Text style={[styles.syncToggleHelper, { color: colors.inkMuted }]}>
                      Creates a matching Expense/Income entry and updates when repaid
                    </Text>
                  </View>
                  <Switch
                    value={debtSyncToFinance}
                    onValueChange={(val) => {
                      haptics.select();
                      setDebtSyncToFinance(val);
                    }}
                    trackColor={{ false: colors.creamMuted, true: colors.peach }}
                    thumbColor={colors.creamCard}
                    ios_backgroundColor={colors.creamMuted}
                    accessibilityLabel="Sync with Finance cashflow"
                  />
                </View>

                {debtSyncToFinance ? (
                  <View style={styles.syncAccountWrap}>
                    <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Account</Text>
                    <View style={styles.accountsPickerRow}>
                      {FINANCE_ACCOUNTS.map((acc) => {
                        const active = debtAccount === acc.id;
                        return (
                          <Pressable
                            key={acc.id}
                            onPress={() => {
                              haptics.select();
                              setDebtAccount(acc.id);
                            }}
                            style={[
                              styles.accountPickerChip,
                              {
                                backgroundColor: active ? colors.peachSoft : colors.cream,
                                borderColor: active
                                  ? isNight
                                    ? colors.peachDark
                                    : colors.peach
                                  : colors.borderStrong,
                              },
                            ]}
                          >
                            <FinanceAccountIcon
                              account={acc.id}
                              size={14}
                              color={active ? peachInk : colors.inkMuted}
                            />
                            <Text
                              style={[
                                styles.catPillText,
                                { color: active ? peachInk : colors.inkSoft },
                              ]}
                              numberOfLines={1}
                            >
                              {acc.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>

              <TactileButton
                label="Save IOU"
                variant="peach"
                size="lg"
                fullWidth
                onPress={handleSaveDebt}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* RECORD PARTIAL PAYMENT MODAL */}
      <Modal
        visible={paymentDebtTarget !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPaymentDebtTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setPaymentDebtTarget(null)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Record Payment</Text>
              <Pressable
                onPress={() => setPaymentDebtTarget(null)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            {paymentDebtTarget ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.modalBody}
              >
                {/* Target Summary Header */}
                {(() => {
                  const remaining = getDebtRemaining(paymentDebtTarget);
                  const isOwedToMe = paymentDebtTarget.direction === 'owed_to_me';
                  const parsedPayment = roundMoney(parseAmountInput(paymentAmountInput));
                  return (
                    <>
                      <View
                        style={[
                          styles.paymentTargetCard,
                          {
                            backgroundColor: colors.creamCard,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.avatarCircleLg,
                            { backgroundColor: getPersonAvatarColor(paymentDebtTarget.personName) },
                          ]}
                        >
                          <Text style={styles.avatarInitialsLg}>
                            {getInitials(paymentDebtTarget.personName)}
                          </Text>
                        </View>
                        <View style={styles.flex}>
                          <Text
                            style={[styles.debtPersonName, { color: colors.ink }]}
                            numberOfLines={1}
                          >
                            {paymentDebtTarget.personName}
                          </Text>
                          <Text
                            style={[styles.debtReason, { color: colors.inkSoft }]}
                            numberOfLines={1}
                          >
                            {paymentDebtTarget.reason || 'Personal IOU'}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                            Remaining
                          </Text>
                          <Text
                            style={[
                              styles.debtRemainingText,
                              { color: isOwedToMe ? sageInk : blushInk },
                            ]}
                          >
                            {formatMoney(finance.currencySymbol, remaining)}
                          </Text>
                        </View>
                      </View>

                      {paymentError ? (
                        <View
                          style={[
                            styles.inlineError,
                            { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                          ]}
                        >
                          <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                          <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                            {paymentError}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.fieldGroup}>
                        <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                          Payment Amount ({finance.currencySymbol})
                        </Text>
                        <TextInput
                          ref={paymentInputRef}
                          value={paymentAmountInput}
                          onChangeText={(txt) => {
                            setPaymentAmountInput(sanitizeAmountInput(txt));
                            if (paymentError) setPaymentError(null);
                          }}
                          placeholder="0.00"
                          placeholderTextColor={colors.inkMuted}
                          keyboardType="decimal-pad"
                          autoFocus
                          style={[
                            styles.input,
                            styles.amountInput,
                            {
                              backgroundColor: colors.creamCard,
                              borderColor: colors.borderStrong,
                              color: isOwedToMe ? sageInk : blushInk,
                            },
                          ]}
                        />

                        {/* Quick Chips: Half & Full Remaining */}
                        <View style={styles.quickPaymentRow}>
                          <Pressable
                            onPress={() => {
                              haptics.select();
                              const half = roundMoney(remaining / 2);
                              setPaymentAmountInput(String(half));
                              if (paymentError) setPaymentError(null);
                            }}
                            style={[
                              styles.quickPayChip,
                              {
                                backgroundColor: colors.creamMuted,
                                borderColor: colors.borderStrong,
                              },
                            ]}
                          >
                            <Text style={[styles.quickPayChipText, { color: colors.ink }]}>
                              Half ({formatMoney(finance.currencySymbol, roundMoney(remaining / 2))})
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => {
                              haptics.select();
                              setPaymentAmountInput(String(remaining));
                              if (paymentError) setPaymentError(null);
                            }}
                            style={[
                              styles.quickPayChip,
                              {
                                backgroundColor: isOwedToMe ? colors.sageSoft : colors.blushSoft,
                                borderColor: isOwedToMe
                                  ? isNight
                                    ? colors.borderStrong
                                    : colors.sage
                                  : isNight
                                    ? colors.borderStrong
                                    : colors.blush,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.quickPayChipText,
                                { color: isOwedToMe ? sageInk : blushInk },
                              ]}
                            >
                              Full Remaining ({formatMoney(finance.currencySymbol, remaining)})
                            </Text>
                          </Pressable>
                        </View>

                        {parsedPayment > remaining + 0.005 ? (
                          <Text style={[styles.tinyMeta, { color: skyInk }]}>
                            Covers full balance and marks this IOU settled.
                          </Text>
                        ) : null}
                      </View>

                      {paymentDebtTarget.syncToFinance !== false ? (
                        <View style={styles.fieldGroup}>
                          <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                            Account
                          </Text>
                          <View style={styles.accountsPickerRow}>
                            {FINANCE_ACCOUNTS.map((acc) => {
                              const active = paymentAccount === acc.id;
                              return (
                                <Pressable
                                  key={acc.id}
                                  onPress={() => {
                                    haptics.select();
                                    setPaymentAccount(acc.id);
                                  }}
                                  style={[
                                    styles.accountPickerChip,
                                    {
                                      backgroundColor: active
                                        ? colors.peachSoft
                                        : colors.creamCard,
                                      borderColor: active
                                        ? isNight
                                          ? colors.peachDark
                                          : colors.peach
                                        : colors.borderStrong,
                                    },
                                  ]}
                                >
                                  <FinanceAccountIcon
                                    account={acc.id}
                                    size={14}
                                    color={active ? peachInk : colors.inkMuted}
                                  />
                                  <Text
                                    style={[
                                      styles.catPillText,
                                      { color: active ? peachInk : colors.inkSoft },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {acc.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      ) : null}

                      <TactileButton
                        label="Save Payment"
                        variant="peach"
                        size="lg"
                        fullWidth
                        onPress={handleSaveDebtPayment}
                      />
                    </>
                  );
                })()}
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* BUDGET EDITOR MODAL */}
      <Modal
        visible={budgetModalTarget !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setBudgetModalTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setBudgetModalTarget(null)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {budgetModalTarget?.kind === 'category'
                  ? `${budgetModalTarget.label} Budget`
                  : 'Monthly Overall Budget'}
              </Text>
              <Pressable
                onPress={() => setBudgetModalTarget(null)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              {budgetModalError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                    {budgetModalError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Monthly Limit ({finance.currencySymbol})
                </Text>
                <TextInput
                  value={budgetModalValue}
                  onChangeText={(txt) => {
                    setBudgetModalValue(sanitizeAmountInput(txt));
                    if (budgetModalError) setBudgetModalError(null);
                  }}
                  placeholder="e.g. 5000"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                  autoFocus
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
                {budgetModalTarget?.kind === 'category' ? (
                  <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                    Spent in {formatShortMonthFromYM(activeMonth)}:{' '}
                    {formatMoney(
                      finance.currencySymbol,
                      spentByExpenseCategory.get(budgetModalTarget.categoryId) ?? 0,
                    )}
                  </Text>
                ) : null}
              </View>

              <View style={styles.modalActionsRow}>
                <TactileButton
                  label="Clear"
                  variant="cream"
                  size="md"
                  onPress={handleClearBudgetModal}
                />
                <TactileButton
                  label="Save Budget"
                  variant="peach"
                  size="md"
                  style={styles.flex}
                  onPress={handleSaveBudgetModal}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD RECURRING BILL MODAL */}
      <Modal
        visible={showBillModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowBillModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.modalDismissLayer} onPress={() => setShowBillModal(false)} />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>New Recurring Bill</Text>
              <Pressable
                onPress={() => setShowBillModal(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              {billError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>{billError}</Text>
                </View>
              ) : null}

              <View
                style={[
                  styles.splitToggle,
                  { backgroundColor: colors.creamMuted, borderColor: colors.border },
                ]}
              >
                {(['expense', 'income'] as const).map((t) => {
                  const active = billType === t;
                  const activeInk = t === 'income' ? sageInk : blushInk;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => handleSwitchBillType(t)}
                      style={[
                        styles.splitToggleBtn,
                        active && {
                          backgroundColor: colors.creamCard,
                          borderColor: t === 'income' ? colors.sage : colors.blush,
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.splitToggleText,
                          { color: active ? activeInk : colors.inkMuted },
                        ]}
                      >
                        {t === 'expense' ? 'Expense' : 'Income'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Bill Title</Text>
                <TextInput
                  value={billTitle}
                  onChangeText={(txt) => {
                    setBillTitle(txt);
                    if (billError) setBillError(null);
                  }}
                  placeholder="e.g. Home Rent, Wi-Fi, Netflix"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.billInlinePair}>
                <View style={[styles.fieldGroup, styles.flex]}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Amount ({finance.currencySymbol})
                  </Text>
                  <TextInput
                    value={billAmount}
                    onChangeText={(txt) => {
                      setBillAmount(sanitizeAmountInput(txt));
                      if (billError) setBillError(null);
                    }}
                    placeholder="0.00"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.amountInput,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <View style={[styles.fieldGroup, { width: 108 }]}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Due Day</Text>
                  <TextInput
                    value={billDueDay}
                    onChangeText={(txt) => {
                      const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                      setBillDueDay(digits);
                    }}
                    placeholder="1-31"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      styles.amountInput,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                        textAlign: 'center',
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Category</Text>
                <View style={styles.wrapRow}>
                  {billModalCategories.map((cat) => {
                    const active = billCategoryId === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => {
                          haptics.select();
                          setBillCategoryId(cat.id);
                        }}
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: active
                              ? `${cat.colorHex}${isNight ? '35' : '28'}`
                              : colors.creamCard,
                            borderColor: active ? cat.colorHex : colors.borderStrong,
                          },
                        ]}
                      >
                        <FinanceCategoryIcon
                          categoryId={cat.id}
                          size={14}
                          color={active ? cat.colorHex : colors.inkMuted}
                        />
                        <Text
                          style={[
                            styles.catPillText,
                            { color: active ? colors.ink : colors.inkSoft },
                          ]}
                        >
                          {cat.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Account</Text>
                <View style={styles.accountsPickerRow}>
                  {FINANCE_ACCOUNTS.map((acc) => {
                    const active = billAccount === acc.id;
                    return (
                      <Pressable
                        key={acc.id}
                        onPress={() => {
                          haptics.select();
                          setBillAccount(acc.id);
                        }}
                        style={[
                          styles.accountPickerChip,
                          {
                            backgroundColor: active ? colors.peachSoft : colors.creamCard,
                            borderColor: active
                              ? isNight
                                ? colors.peachDark
                                : colors.peach
                              : colors.borderStrong,
                          },
                        ]}
                      >
                        <FinanceAccountIcon
                          account={acc.id}
                          size={14}
                          color={active ? peachInk : colors.inkMuted}
                        />
                        <Text
                          style={[
                            styles.catPillText,
                            { color: active ? peachInk : colors.inkSoft },
                          ]}
                          numberOfLines={1}
                        >
                          {acc.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <TactileButton
                label="Save Recurring Bill"
                variant="peach"
                size="lg"
                fullWidth
                onPress={handleSaveBill}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD / EDIT SAVINGS GOAL MODAL */}
      <Modal
        visible={showSavingsGoalModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSavingsGoalModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowSavingsGoalModal(false)}
          />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingSavingsGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </Text>
              <Pressable
                onPress={() => setShowSavingsGoalModal(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {savingsGoalError ? (
                <View
                  style={[
                    styles.inlineError,
                    {
                      backgroundColor: colors.dangerSoft,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                    {savingsGoalError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Goal Name</Text>
                <TextInput
                  value={savingsGoalName}
                  onChangeText={(txt) => {
                    setSavingsGoalName(txt);
                    if (savingsGoalError) setSavingsGoalError(null);
                  }}
                  placeholder="e.g. Emergency Fund, New Phone, Travel"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Target Amount ({finance.currencySymbol}, optional)
                </Text>
                <TextInput
                  value={savingsGoalTarget}
                  onChangeText={(txt) => {
                    setSavingsGoalTarget(sanitizeAmountInput(txt));
                    if (savingsGoalError) setSavingsGoalError(null);
                  }}
                  placeholder="Leave blank for open-ended goal"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              {!editingSavingsGoal ? (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Initial Deposit ({finance.currencySymbol}, optional)
                  </Text>
                  <TextInput
                    value={savingsGoalInitial}
                    onChangeText={(txt) => {
                      setSavingsGoalInitial(sanitizeAmountInput(txt));
                      if (savingsGoalError) setSavingsGoalError(null);
                    }}
                    placeholder="0"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Color</Text>
                <View style={styles.colorPickerRow}>
                  {SAVINGS_GOAL_COLORS.map((hex) => {
                    const active = savingsGoalColor === hex;
                    return (
                      <Pressable
                        key={hex}
                        onPress={() => {
                          haptics.select();
                          setSavingsGoalColor(hex);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Select color ${hex}`}
                        style={[
                          styles.colorDotChoice,
                          {
                            backgroundColor: hex,
                            borderColor: active ? colors.ink : 'transparent',
                          },
                        ]}
                      >
                        {active ? (
                          <Check size={14} color="#2A1F1A" strokeWidth={3} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Note (optional)
                </Text>
                <TextInput
                  value={savingsGoalNote}
                  onChangeText={setSavingsGoalNote}
                  placeholder="Why you're saving for this..."
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.modalActionsRow}>
                {editingSavingsGoal ? (
                  <Pressable
                    onPress={() => handleDeleteSavingsGoal(editingSavingsGoal, true)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete savings goal"
                    style={[
                      styles.modalDeleteBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <Trash2 size={18} color={dangerInk} strokeWidth={2.3} />
                  </Pressable>
                ) : null}
                <View style={styles.flex}>
                  <TactileButton
                    label={editingSavingsGoal ? 'Save Changes' : 'Create Goal'}
                    variant="peach"
                    size="lg"
                    fullWidth
                    onPress={handleSaveSavingsGoal}
                  />
                </View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* DEPOSIT / WITHDRAW SAVINGS MODAL */}
      <Modal
        visible={savingsMoveTarget !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSavingsMoveTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setSavingsMoveTarget(null)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {savingsMoveKind === 'deposit' ? 'Add Deposit' : 'Withdraw Savings'}
              </Text>
              <Pressable
                onPress={() => setSavingsMoveTarget(null)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {savingsMoveTarget ? (
                <View
                  style={[
                    styles.paymentTargetCard,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.savingsColorDot,
                      {
                        backgroundColor:
                          savingsMoveTarget.colorHex || SAVINGS_GOAL_COLORS[0],
                      },
                    ]}
                  />
                  <View style={styles.flex}>
                    <Text
                      style={[styles.savingsGoalTitle, { color: colors.ink }]}
                      numberOfLines={1}
                    >
                      {savingsMoveTarget.name}
                    </Text>
                    <Text style={[styles.tinyMeta, { color: colors.inkMuted }]}>
                      Current balance:{' '}
                      <Text style={{ color: sageInk, fontFamily: fonts.extraBold }}>
                        {formatMoney(finance.currencySymbol, savingsMoveTarget.currentAmount)}
                      </Text>
                    </Text>
                  </View>
                </View>
              ) : null}

              <View
                style={[
                  styles.splitToggle,
                  {
                    backgroundColor: colors.creamMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                {(['deposit', 'withdraw'] as const).map((k) => {
                  const active = savingsMoveKind === k;
                  const activeInk = k === 'deposit' ? sageInk : blushInk;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => {
                        haptics.select();
                        setSavingsMoveKind(k);
                        setSavingsMoveError(null);
                      }}
                      style={[
                        styles.splitToggleBtn,
                        active && {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.borderStrong,
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.splitToggleText,
                          { color: active ? activeInk : colors.inkMuted },
                        ]}
                      >
                        {k === 'deposit' ? 'Deposit' : 'Withdraw'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {savingsMoveError ? (
                <View
                  style={[
                    styles.inlineError,
                    {
                      backgroundColor: colors.dangerSoft,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                    {savingsMoveError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Amount ({finance.currencySymbol})
                </Text>
                <TextInput
                  ref={savingsMoveAmountRef}
                  value={savingsMoveAmount}
                  onChangeText={(txt) => {
                    setSavingsMoveAmount(sanitizeAmountInput(txt));
                    if (savingsMoveError) setSavingsMoveError(null);
                  }}
                  placeholder="0.00"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                  autoFocus
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
                {depositExceedsAvailable ? (
                  <View
                    style={[
                      styles.depositHintBox,
                      {
                        backgroundColor: colors.honeySoft,
                        borderColor: colors.honey,
                      },
                    ]}
                  >
                    <AlertCircle size={14} color={honeyInk} strokeWidth={2.3} />
                    <Text style={[styles.depositHintText, { color: honeyInk }]}>
                      Exceeds net available balance (
                      {availableAfterSavings < -0.005 ? '-' : ''}
                      {formatMoney(
                        finance.currencySymbol,
                        Math.abs(availableAfterSavings),
                      )}
                      ) — still allowed if using external savings
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRowBetween}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Date (YYYY-MM-DD)
                  </Text>
                  <View style={styles.dateQuickRow}>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setSavingsMoveDate(todayDayKey);
                        if (savingsMoveError) setSavingsMoveError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            savingsMoveDate === todayDayKey
                              ? colors.peachSoft
                              : colors.creamMuted,
                          borderColor:
                            savingsMoveDate === todayDayKey
                              ? colors.peach
                              : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          {
                            color:
                              savingsMoveDate === todayDayKey
                                ? peachInk
                                : colors.inkSoft,
                          },
                        ]}
                      >
                        Today
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        haptics.select();
                        setSavingsMoveDate(yesterdayDayKey);
                        if (savingsMoveError) setSavingsMoveError(null);
                      }}
                      style={[
                        styles.dateQuickChip,
                        {
                          backgroundColor:
                            savingsMoveDate === yesterdayDayKey
                              ? colors.peachSoft
                              : colors.creamMuted,
                          borderColor:
                            savingsMoveDate === yesterdayDayKey
                              ? colors.peach
                              : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateQuickText,
                          {
                            color:
                              savingsMoveDate === yesterdayDayKey
                                ? peachInk
                                : colors.inkSoft,
                          },
                        ]}
                      >
                        Yesterday
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <TextInput
                  value={savingsMoveDate}
                  onChangeText={(txt) => {
                    setSavingsMoveDate(txt);
                    if (savingsMoveError) setSavingsMoveError(null);
                  }}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Note (optional)
                </Text>
                <TextInput
                  value={savingsMoveNote}
                  onChangeText={setSavingsMoveNote}
                  placeholder={
                    savingsMoveKind === 'deposit'
                      ? 'e.g. Monthly transfer'
                      : 'e.g. Used for booking'
                  }
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <TactileButton
                label={
                  savingsMoveKind === 'deposit' ? 'Save Deposit' : 'Save Withdrawal'
                }
                variant="peach"
                size="lg"
                fullWidth
                onPress={handleSaveSavingsMove}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* CURRENCY PICKER MODAL */}
      <Modal
        visible={showCurrencyPicker}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCurrencyPicker(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowCurrencyPicker(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Select Currency</Text>
              <Pressable
                onPress={() => setShowCurrencyPicker(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.currencyGrid}>
                {SPLIT_CURRENCIES.map((cur) => {
                  const active = finance.currencySymbol === cur.symbol;
                  return (
                    <Pressable
                      key={cur.code}
                      onPress={() => {
                        haptics.select();
                        setFinanceCurrency(cur.symbol);
                        setShowCurrencyPicker(false);
                        showToast('success', `Currency set to ${cur.code} (${cur.symbol})`);
                      }}
                      style={[
                        styles.currencyGridItem,
                        {
                          backgroundColor: active ? colors.peachSoft : colors.creamCard,
                          borderColor: active
                            ? isNight
                              ? colors.peachDark
                              : colors.peach
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.currencyGridSymbol,
                          { color: active ? peachInk : colors.ink },
                        ]}
                      >
                        {cur.symbol}
                      </Text>
                      <Text style={[styles.currencyGridCode, { color: colors.inkSoft }]}>
                        {cur.code}
                      </Text>
                      <Text
                        style={[styles.currencyGridLabel, { color: colors.inkMuted }]}
                        numberOfLines={1}
                      >
                        {cur.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* =================================================================== */}
      {/* SPLIT MODALS (100% preserved!)                                      */}
      {/* =================================================================== */}

      {/* CREATE TRIP MODAL */}
      <Modal
        visible={showCreateTrip}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateTrip(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowCreateTrip(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>New Trip or Group</Text>
              <Pressable
                onPress={() => setShowCreateTrip(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              {createTripError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                    {createTripError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Trip Name</Text>
                <TextInput
                  value={tripNameInput}
                  onChangeText={(txt) => {
                    setTripNameInput(txt);
                    if (createTripError) setCreateTripError(null);
                  }}
                  placeholder="e.g. Goa Weekend"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Currency</Text>
                <View style={styles.wrapRow}>
                  {SPLIT_CURRENCIES.map((cur) => {
                    const active = tripCurrency === cur.symbol;
                    return (
                      <Pressable
                        key={cur.code}
                        onPress={() => {
                          haptics.select();
                          setTripCurrency(cur.symbol);
                        }}
                        style={[
                          styles.chipPill,
                          {
                            backgroundColor: active ? colors.peach : colors.creamCard,
                            borderColor: active ? colors.peachDark : colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipPillText,
                            { color: active ? colors.inkInverse : colors.ink },
                          ]}
                        >
                          {cur.symbol}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Friends (optional — comma separated or add chips)
                </Text>
                <View style={styles.inlineInputRow}>
                  <TextInput
                    value={tripFriendsRaw}
                    onChangeText={setTripFriendsRaw}
                    placeholder="e.g. Ali, Sara, Sam"
                    placeholderTextColor={colors.inkMuted}
                    returnKeyType="done"
                    onSubmitEditing={addPendingFriendChips}
                    style={[
                      styles.input,
                      styles.flex,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                  <TactileButton
                    label="Add"
                    size="sm"
                    variant="cream"
                    onPress={addPendingFriendChips}
                  />
                </View>
                {tripFriendChips.length > 0 ? (
                  <View style={styles.wrapRow}>
                    <View
                      style={[
                        styles.friendTag,
                        { backgroundColor: colors.peachSoft, borderColor: colors.peach },
                      ]}
                    >
                      <Text style={[styles.friendTagText, { color: peachInk }]}>You</Text>
                    </View>
                    {tripFriendChips.map((friend) => (
                      <Pressable
                        key={friend}
                        onPress={() => {
                          haptics.select();
                          setTripFriendChips((prev) => prev.filter((f) => f !== friend));
                        }}
                        style={[
                          styles.friendTag,
                          { backgroundColor: colors.creamCard, borderColor: colors.borderStrong },
                        ]}
                      >
                        <Text style={[styles.friendTagText, { color: colors.ink }]}>
                          {friend}
                        </Text>
                        <X size={12} color={colors.inkMuted} strokeWidth={2.6} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              <TactileButton
                label="Create Trip"
                variant="peach"
                size="lg"
                fullWidth
                onPress={handleCreateTripSubmit}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD EXPENSE MODAL (SPLIT) */}
      <Modal
        visible={showAddExpense}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddExpense(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowAddExpense(false)}
          />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                Add Expense{activeTrip ? ` (${activeTrip.currencySymbol})` : ''}
              </Text>
              <Pressable
                onPress={() => setShowAddExpense(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            {activeTrip ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.modalBody}
              >
                {expError ? (
                  <View
                    style={[
                      styles.inlineError,
                      { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                    ]}
                  >
                    <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                    <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                      {expError}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>What was it?</Text>
                  <TextInput
                    value={expTitle}
                    onChangeText={(txt) => {
                      setExpTitle(txt);
                      if (expError) setExpError(null);
                    }}
                    placeholder="e.g. Beachside Dinner"
                    placeholderTextColor={colors.inkMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Amount ({activeTrip.currencySymbol})
                  </Text>
                  <TextInput
                    value={expAmount}
                    onChangeText={(txt) => {
                      setExpAmount(sanitizeAmountInput(txt));
                      if (expError) setExpError(null);
                    }}
                    placeholder="0.00"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.amountInput,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Category</Text>
                  <View style={styles.wrapRow}>
                    {CATEGORY_OPTIONS.map((opt) => {
                      const active = expCategory === opt.id;
                      const cat = categoryPalette[opt.id];
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => {
                            haptics.select();
                            setExpCategory(opt.id);
                          }}
                          style={[
                            styles.catPill,
                            {
                              backgroundColor: active ? cat.bg : colors.creamCard,
                              borderColor: active ? cat.border : colors.borderStrong,
                            },
                          ]}
                        >
                          <CategoryIcon
                            category={opt.id}
                            size={15}
                            color={active ? cat.fg : colors.inkMuted}
                          />
                          <Text
                            style={[
                              styles.catPillText,
                              { color: active ? cat.fg : colors.inkSoft },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Paid by</Text>
                  <View style={styles.wrapRow}>
                    {activeTrip.members.map((m) => {
                      const active = expPaidById === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => {
                            haptics.select();
                            setExpPaidById(m.id);
                          }}
                          style={[
                            styles.memberSelectChip,
                            {
                              backgroundColor: active ? colors.sage : colors.creamCard,
                              borderColor: active ? colors.sageDark : colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.avatarMini,
                              { backgroundColor: active ? colors.creamCard : m.colorHex },
                            ]}
                          >
                            <Text style={styles.avatarMiniText}>{getInitials(m.name)}</Text>
                          </View>
                          <Text
                            style={[
                              styles.memberSelectText,
                              { color: active ? colors.inkInverse : colors.ink },
                            ]}
                          >
                            {m.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Split mode</Text>
                  <View
                    style={[
                      styles.splitToggle,
                      {
                        backgroundColor: colors.creamMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {(['equal', 'exact'] as const).map((modeOpt) => {
                      const active = expSplitMode === modeOpt;
                      return (
                        <Pressable
                          key={modeOpt}
                          onPress={() => {
                            haptics.select();
                            setExpSplitMode(modeOpt);
                            setExpError(null);
                          }}
                          style={[
                            styles.splitToggleBtn,
                            active && {
                              backgroundColor: colors.creamCard,
                              borderColor: colors.borderStrong,
                              borderWidth: 1.5,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.splitToggleText,
                              { color: active ? colors.ink : colors.inkMuted },
                            ]}
                          >
                            {modeOpt === 'equal' ? 'Equal' : 'Exact'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <View style={styles.labelRowBetween}>
                    <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                      Split between ({expParticipantIds.length})
                    </Text>
                    <Pressable onPress={selectAllParticipants} hitSlop={8}>
                      <Text style={[styles.shortcutText, { color: peachInk }]}>Select All</Text>
                    </Pressable>
                  </View>
                  <View style={styles.wrapRow}>
                    {activeTrip.members.map((m) => {
                      const selected = expParticipantIds.includes(m.id);
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => toggleParticipant(m.id)}
                          style={[
                            styles.memberSelectChip,
                            {
                              backgroundColor: selected ? colors.peachSoft : colors.creamCard,
                              borderColor: selected ? colors.peach : colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.checkDot,
                              {
                                backgroundColor: selected ? colors.peach : 'transparent',
                                borderColor: selected ? colors.peachDark : colors.borderStrong,
                              },
                            ]}
                          >
                            {selected ? (
                              <Check size={10} color={colors.inkInverse} strokeWidth={3.2} />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.memberSelectText,
                              { color: selected ? colors.ink : colors.inkMuted },
                            ]}
                          >
                            {m.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {expSplitMode === 'equal' && equalPerPersonPreview !== null ? (
                    <View
                      style={[
                        styles.previewBox,
                        { backgroundColor: colors.skySoft, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.previewText, { color: skyInk }]}>
                        Each person pays{' '}
                        <Text style={{ fontFamily: fonts.black }}>
                          {formatMoney(activeTrip.currencySymbol, equalPerPersonPreview)}
                        </Text>{' '}
                        ({expParticipantIds.length}{' '}
                        {expParticipantIds.length === 1 ? 'way' : 'ways'})
                      </Text>
                    </View>
                  ) : null}

                  {expSplitMode === 'exact' ? (
                    <View
                      style={[
                        styles.exactBox,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <View style={styles.labelRowBetween}>
                        <View
                          style={[
                            styles.remainingBadge,
                            {
                              backgroundColor:
                                Math.abs(exactSumInfo.remaining) <= 0.02 && expTotalNumber > 0
                                  ? colors.sageSoft
                                  : colors.blushSoft,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.remainingText,
                              {
                                color:
                                  Math.abs(exactSumInfo.remaining) <= 0.02 && expTotalNumber > 0
                                    ? sageInk
                                    : blushInk,
                              },
                            ]}
                          >
                            Remaining: {exactSumInfo.remaining < 0 ? '-' : ''}
                            {activeTrip.currencySymbol}
                            {activeTrip.currencySymbol.length > 1 ? ' ' : ''}
                            {Math.abs(exactSumInfo.remaining).toFixed(2)}
                          </Text>
                        </View>
                        <Pressable onPress={prefillExactEvenly} hitSlop={8}>
                          <Text style={[styles.shortcutText, { color: skyInk }]}>
                            Split evenly
                          </Text>
                        </Pressable>
                      </View>

                      {expParticipantIds.length === 0 ? (
                        <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                          Select participants above to enter exact shares.
                        </Text>
                      ) : (
                        expParticipantIds.map((pid) => {
                          const mem = memberById.get(pid);
                          if (!mem) return null;
                          return (
                            <View key={pid} style={styles.exactRow}>
                              <View
                                style={[
                                  styles.avatarCircle,
                                  { backgroundColor: mem.colorHex },
                                ]}
                              >
                                <Text style={styles.avatarInitials}>
                                  {getInitials(mem.name)}
                                </Text>
                              </View>
                              <Text
                                style={[styles.exactName, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {mem.name}
                              </Text>
                              <TextInput
                                value={expExactMap[pid] ?? ''}
                                onChangeText={(txt) => {
                                  const clean = sanitizeAmountInput(txt);
                                  setExpExactMap((prev) => ({ ...prev, [pid]: clean }));
                                  if (expError) setExpError(null);
                                }}
                                placeholder="0.00"
                                placeholderTextColor={colors.inkMuted}
                                keyboardType="decimal-pad"
                                style={[
                                  styles.exactInput,
                                  {
                                    backgroundColor: colors.cream,
                                    borderColor: colors.borderStrong,
                                    color: colors.ink,
                                  },
                                ]}
                              />
                            </View>
                          );
                        })
                      )}
                    </View>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Note (optional)
                  </Text>
                  <TextInput
                    value={expNote}
                    onChangeText={setExpNote}
                    placeholder="e.g. Paid via UPI, included tip"
                    placeholderTextColor={colors.inkMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <TactileButton
                  label="Save Expense"
                  variant="peach"
                  size="lg"
                  fullWidth
                  onPress={handleSaveExpense}
                />
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* TRIP SWITCHER BOTTOM-SHEET MODAL */}
      <Modal
        visible={showTripPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTripPicker(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowTripPicker(false)}
          />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                Switch Trip ({trips.length})
              </Text>
              <Pressable
                onPress={() => setShowTripPicker(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <View style={styles.tripPickerInner}>
              {trips.length > 3 ? (
                <View
                  style={[
                    styles.searchWrap,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Search size={16} color={colors.inkMuted} strokeWidth={2.3} />
                  <TextInput
                    value={tripSearch}
                    onChangeText={setTripSearch}
                    placeholder="Search trips..."
                    placeholderTextColor={colors.inkMuted}
                    style={[styles.searchInput, { color: colors.ink }]}
                  />
                  {tripSearch.length > 0 ? (
                    <Pressable onPress={() => setTripSearch('')} hitSlop={8}>
                      <X size={15} color={colors.inkMuted} strokeWidth={2.5} />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.tripPickerList}
                style={styles.tripPickerScroll}
              >
                {filteredTripPickerItems.length === 0 ? (
                  <View style={styles.tripPickerEmpty}>
                    <Search size={22} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                      No trips match &quot;{tripSearch.trim()}&quot;
                    </Text>
                  </View>
                ) : (
                  filteredTripPickerItems.map(({ trip, totalSpent, myNet }) => {
                    const isActive = activeTrip?.id === trip.id;
                    const isPos = myNet > 0.005;
                    const isNeg = myNet < -0.005;
                    const netText = isPos
                      ? `+${formatMoney(trip.currencySymbol, myNet)}`
                      : isNeg
                        ? `-${formatMoney(trip.currencySymbol, Math.abs(myNet))}`
                        : 'All settled';
                    const netColor = isPos ? sageInk : isNeg ? blushInk : colors.inkMuted;

                    return (
                      <Pressable
                        key={trip.id}
                        onPress={() => {
                          haptics.select();
                          setSelectedTripId(trip.id);
                          setShowTripPicker(false);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isActive }}
                        style={[
                          styles.tripPickerRow,
                          {
                            backgroundColor: isActive ? colors.peachSoft : colors.creamCard,
                            borderColor: isActive
                              ? isNight
                                ? colors.peachDark
                                : colors.peach
                              : colors.border,
                          },
                        ]}
                      >
                        <View style={styles.flex}>
                          <Text
                            style={[styles.tripPickerName, { color: colors.ink }]}
                            numberOfLines={1}
                          >
                            {trip.name}
                          </Text>
                          <Text
                            style={[styles.tripPickerMeta, { color: colors.inkSoft }]}
                            numberOfLines={1}
                          >
                            {trip.members.length}{' '}
                            {trip.members.length === 1 ? 'member' : 'members'} • Spent{' '}
                            {formatMoney(trip.currencySymbol, totalSpent)}
                          </Text>
                        </View>

                        <View style={styles.tripPickerRight}>
                          <Text
                            style={[styles.tripPickerNet, { color: netColor }]}
                            numberOfLines={1}
                          >
                            {netText}
                          </Text>
                          {isActive ? (
                            <View
                              style={[
                                styles.tripActiveCheck,
                                { backgroundColor: colors.peach },
                              ]}
                            >
                              <Check size={12} color={colors.inkInverse} strokeWidth={3} />
                            </View>
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>

              <TactileButton
                label="Create New Trip"
                variant="peach"
                size="lg"
                fullWidth
                icon={<Plus size={17} color={colors.inkInverse} strokeWidth={2.8} />}
                onPress={() => {
                  setShowTripPicker(false);
                  openCreateTripModal();
                }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontFamily: fonts.black,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 1,
  },
  modeWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 8,
  },
  modeBar: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  modeLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 6,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxxl,
    gap: 13,
  },

  // --- Finance Header / Hero ---
  monthBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthSwitcher: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabelWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  monthLabelText: {
    fontFamily: fonts.black,
    fontSize: 14,
  },
  currencyChip: {
    height: 42,
    minWidth: 46,
    paddingHorizontal: 12,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyChipText: {
    fontFamily: fonts.black,
    fontSize: 14,
  },
  heroCard: {
    gap: 14,
    padding: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroEyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  heroBigValue: {
    fontFamily: fonts.black,
    fontSize: 34,
    letterSpacing: -0.7,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  heroWalletLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
    alignSelf: 'flex-start',
  },
  heroWalletText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  heroAvailableTextCol: {
    flexShrink: 1,
    gap: 1,
  },
  heroAvailableSub: {
    fontFamily: fonts.semiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: 2,
  },
  savingsPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  heroStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroStatBox: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 4,
  },
  heroStatLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroStatDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  heroStatLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  heroStatValue: {
    fontFamily: fonts.black,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  budgetBarCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 7,
  },
  budgetBarTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  budgetBarMeta: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  budgetBarSub: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  progressTrack: {
    height: 8,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  progressTrackThin: {
    height: 5,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  setBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  setBudgetBtnText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  heroDebtStrip: {
    flexDirection: 'row',
    gap: 10,
  },
  heroDebtPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  debtPillIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debtPillTextCol: {
    flex: 1,
    minWidth: 0,
  },
  debtPillLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
  },
  debtPillValue: {
    fontFamily: fonts.black,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  quickAddCardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  quickAddIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  accountsPanelCard: {
    padding: 12,
  },
  miniSectionValue: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  // --- Accounts Strip ---
  accountsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  accountCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 3,
  },
  accountIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  accountLabel: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  accountBalance: {
    fontFamily: fonts.black,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },

  // --- Spacious 4-Tab Top-Level Finance Bar ---
  financeTabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  financeTabItem: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  financeTabIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 20,
  },
  financeTabDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  financeTabLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    letterSpacing: -0.1,
  },

  // --- Dedicated Savings Goals ---
  savingsHeroCard: {
    gap: 12,
    padding: 18,
  },
  savingsHeroCaption: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginTop: 4,
  },
  savingsIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsMiniPill: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 11,
    gap: 2,
  },
  savingsMiniPillLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
  },
  savingsMiniPillValue: {
    fontFamily: fonts.black,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  starterGoalsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  starterGoalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  starterGoalChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  savingsGoalCard: {
    gap: 11,
    padding: 14,
  },
  savingsGoalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  savingsColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  savingsColorDotSm: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  savingsGoalTitle: {
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  savingsHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savingsIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsAmountBlock: {
    gap: 7,
  },
  savingsGoalAmt: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  savingsActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savingsMoveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  savingsMoveBtnText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  savingsLogWrap: {
    gap: 8,
    paddingTop: 2,
  },
  savingsLogToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  savingsLogToggleText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  savingsLogList: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 7,
  },
  savingsLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savingsLogKind: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  savingsLogDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    marginTop: 1,
  },
  savingsLogAmt: {
    fontFamily: fonts.black,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  statsSavingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  statsSavingsIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsSavingsLabel: {
    fontFamily: fonts.black,
    fontSize: 13.5,
  },
  statsSavingsSub: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    marginTop: 1,
  },
  statsSavingsValue: {
    fontFamily: fonts.black,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  colorPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  colorDotChoice: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- Sub-tabs ---
  segmentBar: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 3,
  },
  segmentBarScrollOuter: {
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
  },
  segmentBarScrollContent: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  segmentItemScroll: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: radii.pill,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
  },
  segmentItemCompact: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radii.pill,
  },
  segmentLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  segmentLabelCompact: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  segmentCount: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.pill,
  },
  segmentCountText: {
    fontFamily: fonts.black,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  // --- Finance Transactions ---
  quickActionRow: {
    flexDirection: 'row',
    gap: 9,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 4,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 13.5,
    paddingVertical: 4,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  filterPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  countHint: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  searchToggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  depositHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 6,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  depositHintText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 11.5,
    lineHeight: 16,
  },
  emptyIconSmall: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
  },
  txIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  txMeta: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    marginTop: 2,
  },
  txNote: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    marginTop: 2,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  txAmount: {
    fontFamily: fonts.black,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },

  // --- Finance Categories ---
  catBreakdownRow: {
    gap: 7,
  },
  catBreakdownTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catMiniIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBreakdownLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  catBreakdownRight: {
    alignItems: 'flex-end',
  },
  catBreakdownAmt: {
    fontFamily: fonts.black,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  catBreakdownPct: {
    fontFamily: fonts.semiBold,
    fontSize: 10.5,
  },
  tinyMeta: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },

  // --- Finance Budgets ---
  overallBudgetCard: {
    gap: 11,
    padding: 14,
  },
  prefixBadge: {
    height: 44,
    minWidth: 44,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefixBadgeText: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  budgetStatusInner: {
    gap: 6,
  },
  catBudgetCard: {
    gap: 9,
    padding: 12,
  },
  catBudgetLabel: {
    fontFamily: fonts.black,
    fontSize: 14.5,
  },
  pctPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pctPillText: {
    fontFamily: fonts.black,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  editChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },

  // --- Finance Debts / IOUs ---
  debtSummaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  debtSummaryCard: {
    paddingVertical: 13,
    paddingHorizontal: 13,
    gap: 3,
  },
  debtSummaryLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  debtSummaryValue: {
    fontFamily: fonts.black,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  debtSummaryCount: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  netDebtPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  netDebtPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  linkedTripBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  linkedTripIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkedTripTitle: {
    fontFamily: fonts.black,
    fontSize: 13,
  },
  linkedTripSub: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  viewTripsChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  viewTripsChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },
  debtFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 2,
  },
  byPersonCard: {
    gap: 10,
    padding: 13,
  },
  byPersonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  byPersonName: {
    fontFamily: fonts.black,
    fontSize: 14,
  },
  byPersonMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  byPersonNet: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  debtCard: {
    gap: 11,
    padding: 13,
  },
  debtCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  debtTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  debtPersonName: {
    flexShrink: 1,
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  debtDirectionPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  debtDirectionPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  debtReason: {
    fontFamily: fonts.bold,
    fontSize: 13,
    marginTop: 2,
  },
  debtMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
    marginTop: 5,
  },
  debtDateInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  debtDateText: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  duePillText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  debtAmountBlock: {
    gap: 6,
    paddingTop: 2,
  },
  debtAmountInline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  debtRemainingText: {
    fontFamily: fonts.black,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  debtOfText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  debtActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  debtActionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  debtActionChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  paymentTargetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
  },
  quickPaymentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  quickPayChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  quickPayChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  // --- Finance Bills ---
  billCard: {
    gap: 11,
    padding: 13,
  },
  billActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loggedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  loggedPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  billInlinePair: {
    flexDirection: 'row',
    gap: 10,
  },

  // --- Currency Grid ---
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  currencyGridItem: {
    width: '31%',
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  currencyGridSymbol: {
    fontFamily: fonts.black,
    fontSize: 19,
  },
  currencyGridCode: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  currencyGridLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    textAlign: 'center',
  },

  // --- Accounts Picker ---
  accountsPickerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  accountPickerChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  dateQuickRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dateQuickChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dateQuickText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
  toggleIconRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalDeleteBtn: {
    width: 52,
    height: 52,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- Shared & Split Styles ---
  emptyWrap: {
    paddingTop: spacing.xl,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 22,
    gap: 12,
  },
  emptyIconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
  },
  emptyBody: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 6,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripPillsContent: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  tripPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    maxWidth: 190,
  },
  tripPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  tripPillCurr: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  tripPillCurrText: {
    fontFamily: fonts.black,
    fontSize: 10.5,
  },
  selectorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewCard: {
    gap: 14,
    padding: 16,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  overviewTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  overviewMeta: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    marginTop: 2,
  },
  currencyBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  currencyBadgeText: {
    fontFamily: fonts.black,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 3,
  },
  statLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  statValue: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  avatarsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  avatarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 5,
    paddingRight: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  avatarCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fonts.black,
    fontSize: 10.5,
    color: '#2A1F1A',
  },
  avatarCircleLg: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialsLg: {
    fontFamily: fonts.black,
    fontSize: 13,
    color: '#2A1F1A',
  },
  avatarMini: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMiniText: {
    fontFamily: fonts.black,
    fontSize: 8.5,
    color: '#2A1F1A',
  },
  avatarName: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    maxWidth: 90,
  },
  addFriendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  addFriendChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  section: {
    gap: 12,
  },
  listGap: {
    gap: 10,
  },
  miniSectionHeading: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.7,
    paddingHorizontal: 2,
  },
  subEmptyCard: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 18,
    gap: 8,
  },
  subEmptyTitle: {
    fontFamily: fonts.black,
    fontSize: 16.5,
  },
  subEmptyBody: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
  },
  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseTitle: {
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  expenseMeta: {
    fontFamily: fonts.bold,
    fontSize: 12,
    marginTop: 2,
  },
  expenseDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginTop: 2,
  },
  expenseRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  expenseAmount: {
    fontFamily: fonts.black,
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
  },
  expenseDeleteBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settlementsWrap: {
    marginTop: 6,
    gap: 8,
  },
  settlementList: {
    gap: 7,
  },
  settlementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  settlementText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  settlementDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  settledCard: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 20,
    gap: 8,
  },
  settledIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  settledTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  settledBody: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    textAlign: 'center',
  },
  transferCard: {
    gap: 12,
    padding: 14,
  },
  transferTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  transferPill: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  transferName: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  transferArrowWrap: {
    alignItems: 'center',
    gap: 1,
  },
  owesLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  transferBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  transferAmount: {
    fontFamily: fonts.black,
    fontSize: 21,
    fontVariant: ['tabular-nums'],
  },
  breakdownCard: {
    gap: 12,
    padding: 15,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakdownName: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  youBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  youBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
  },
  breakdownMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  breakdownNet: {
    fontFamily: fonts.black,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  addMemberCard: {
    gap: 10,
    padding: 14,
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: fonts.bold,
    fontSize: 14.5,
  },
  amountInput: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: radii.sm,
    borderWidth: 1.5,
  },
  inlineErrorText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  memberName: {
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  memberNetSmall: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  removeMemberBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(18, 13, 10, 0.55)',
  },
  modalDismissLayer: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    maxHeight: '86%',
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
  },
  modalSheetTall: {
    maxHeight: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  modalTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    gap: 14,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  labelRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shortcutText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    minWidth: 48,
    alignItems: 'center',
  },
  chipPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  friendTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  friendTagText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  catPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  memberSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 7,
    paddingRight: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  memberSelectText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  checkDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitToggle: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  splitToggleBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  splitToggleText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  previewBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginTop: 2,
  },
  previewText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  exactBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
    marginTop: 2,
  },
  remainingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  remainingText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
  },
  exactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  exactName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  exactInput: {
    width: 96,
    borderWidth: 1.5,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontFamily: fonts.extraBold,
    fontSize: 14,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txTitleShrink: {
    flexShrink: 1,
  },
  syncedPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  syncedPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 9.5,
    letterSpacing: 0.2,
  },
  billSyncHint: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    flexShrink: 1,
  },
  syncToggleCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 11,
  },
  syncToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  syncToggleTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  syncToggleHelper: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  syncAccountWrap: {
    gap: 7,
  },
  tripDropdownBtn: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  tripDropdownTextCol: {
    flex: 1,
    minWidth: 0,
  },
  tripDropdownTitle: {
    fontFamily: fonts.black,
    fontSize: 14.5,
  },
  tripDropdownMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginTop: 1,
  },
  tripCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  tripCountPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  tripPickerInner: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: 12,
    flexShrink: 1,
  },
  tripPickerScroll: {
    maxHeight: 380,
  },
  tripPickerList: {
    gap: 8,
    paddingBottom: 4,
  },
  tripPickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  tripPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  tripPickerName: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  tripPickerMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  tripPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripPickerNet: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  tripActiveCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
