// Pure domain types and helpers for Friends & Trips Expense Splitter.

export interface SplitCurrency {
  code: string;
  symbol: string;
  label: string;
}

export const SPLIT_CURRENCIES: readonly SplitCurrency[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham' },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal' },
  { code: 'MYR', symbol: 'RM', label: 'Malaysian Ringgit' },
];

export type ExpenseCategory =
  | 'food'
  | 'stay'
  | 'travel'
  | 'shopping'
  | 'activity'
  | 'other';

export interface SplitMember {
  id: string;
  name: string;
  colorHex: string;
  isMe?: boolean;
}

export interface ExpenseShare {
  memberId: string;
  amount: number;
}

export interface SplitExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidById: string;
  splitMode: 'equal' | 'exact';
  participantIds: string[];
  exactShares?: ExpenseShare[];
  dayKey: string;
  note?: string;
  createdAt: string;
}

export interface SplitSettlement {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  dayKey: string;
  note?: string;
  createdAt: string;
}

export interface SplitTrip {
  id: string;
  name: string;
  currencySymbol: string;
  members: SplitMember[];
  expenses: SplitExpense[];
  settlements: SplitSettlement[];
  createdAt: string;
  updatedAt: string;
}

export interface TripActionResult {
  ok: boolean;
  trip: SplitTrip;
  error?: string;
}

export interface MemberBalanceSummary {
  memberId: string;
  name: string;
  colorHex: string;
  isMe: boolean;
  paid: number;
  share: number;
  settledOut: number;
  settledIn: number;
  net: number;
}

export interface DebtTransfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
}

export interface TripBalanceReport {
  totalSpent: number;
  memberSummaries: MemberBalanceSummary[];
  transfers: DebtTransfer[];
  myNet: number;
}

const PASTEL_MEMBER_COLORS: readonly string[] = [
  '#E89B7C', // peach
  '#8CB89A', // sage
  '#8AB4D8', // sky
  '#B69ED6', // lavender
  '#E4B865', // honey
  '#E29EB2', // blush
  '#7FC1B8', // mint
  '#CFA280', // oat
];

let splitIdCounter = 0;
function makeSplitId(prefix: string): string {
  splitIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${splitIdCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function roundMoney(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const rounded = Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function toCents(n: number): number {
  return Math.round((n + Math.sign(n) * 1e-9) * 100);
}

function formatMoney(symbol: string, amount: number): string {
  const abs = Math.abs(roundMoney(amount));
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  const sep = symbol.length > 1 ? ' ' : '';
  return `${symbol}${sep}${formatted}`;
}

export function createTrip(
  name: string,
  currencySymbol: string,
  memberNames: string[] = [],
  nowIso = new Date().toISOString(),
): SplitTrip {
  const members: SplitMember[] = [
    {
      id: makeSplitId('mem'),
      name: 'You',
      colorHex: PASTEL_MEMBER_COLORS[0],
      isMe: true,
    },
  ];

  let colorIdx = 1;
  for (const rawName of memberNames) {
    const trimmed = rawName.trim();
    if (!trimmed) continue;
    members.push({
      id: makeSplitId('mem'),
      name: trimmed,
      colorHex: PASTEL_MEMBER_COLORS[colorIdx % PASTEL_MEMBER_COLORS.length],
    });
    colorIdx += 1;
  }

  return {
    id: makeSplitId('trip'),
    name: name.trim() || 'Untitled Trip',
    currencySymbol: currencySymbol.trim() || '₹',
    members,
    expenses: [],
    settlements: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function addMemberToTrip(
  trip: SplitTrip,
  name: string,
  nowIso = new Date().toISOString(),
): TripActionResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { ok: false, trip, error: 'Member name cannot be empty.' };
  }
  const colorHex = PASTEL_MEMBER_COLORS[trip.members.length % PASTEL_MEMBER_COLORS.length];
  const member: SplitMember = {
    id: makeSplitId('mem'),
    name: trimmed,
    colorHex,
  };
  return {
    ok: true,
    trip: {
      ...trip,
      members: [...trip.members, member],
      updatedAt: nowIso,
    },
  };
}

export function removeMemberFromTrip(
  trip: SplitTrip,
  memberId: string,
  nowIso = new Date().toISOString(),
): TripActionResult {
  const target = trip.members.find((m) => m.id === memberId);
  if (!target) {
    return { ok: false, trip, error: 'Member not found.' };
  }
  if (target.isMe) {
    return { ok: false, trip, error: 'Cannot remove yourself from the trip.' };
  }

  const inExpenses = trip.expenses.some(
    (exp) =>
      exp.paidById === memberId ||
      exp.participantIds.includes(memberId) ||
      exp.exactShares?.some((s) => s.memberId === memberId && s.amount > 0),
  );
  if (inExpenses) {
    return {
      ok: false,
      trip,
      error: `${target.name} is part of existing expenses.`,
    };
  }

  const inSettlements = trip.settlements.some(
    (s) => s.fromId === memberId || s.toId === memberId,
  );
  if (inSettlements) {
    return {
      ok: false,
      trip,
      error: `${target.name} has recorded settlements.`,
    };
  }

  return {
    ok: true,
    trip: {
      ...trip,
      members: trip.members.filter((m) => m.id !== memberId),
      updatedAt: nowIso,
    },
  };
}

export interface AddExpenseInput {
  id?: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidById: string;
  splitMode: 'equal' | 'exact';
  participantIds: string[];
  exactShares?: ExpenseShare[];
  dayKey: string;
  note?: string;
}

export function addExpenseToTrip(
  trip: SplitTrip,
  input: AddExpenseInput,
  nowIso = new Date().toISOString(),
): TripActionResult {
  const memberIds = new Set(trip.members.map((m) => m.id));
  const title = input.title.trim();
  if (!title) {
    return { ok: false, trip, error: 'Expense title is required.' };
  }

  const amount = roundMoney(input.amount);
  if (!Number.isFinite(input.amount) || amount <= 0) {
    return { ok: false, trip, error: 'Expense amount must be greater than 0.' };
  }

  if (!memberIds.has(input.paidById)) {
    return { ok: false, trip, error: 'Payer must belong to the trip.' };
  }

  const uniqueParticipants = Array.from(
    new Set(input.participantIds.filter((id) => memberIds.has(id))),
  );
  if (uniqueParticipants.length === 0) {
    return { ok: false, trip, error: 'Select at least one participant.' };
  }

  let normalizedExact: ExpenseShare[] | undefined;
  if (input.splitMode === 'exact') {
    const shares = input.exactShares ?? [];
    if (shares.length === 0) {
      return { ok: false, trip, error: 'Exact shares are required for exact split.' };
    }
    let sum = 0;
    normalizedExact = [];
    for (const s of shares) {
      if (!memberIds.has(s.memberId)) {
        return { ok: false, trip, error: 'Exact share includes unknown member.' };
      }
      if (!Number.isFinite(s.amount) || s.amount < 0) {
        return { ok: false, trip, error: 'Exact share amounts must be non-negative.' };
      }
      const rounded = roundMoney(s.amount);
      sum += rounded;
      normalizedExact.push({ memberId: s.memberId, amount: rounded });
    }
    if (Math.abs(roundMoney(sum) - amount) > 0.02) {
      return {
        ok: false,
        trip,
        error: `Exact shares (${roundMoney(sum).toFixed(2)}) must match total (${amount.toFixed(2)}).`,
      };
    }
  }

  const trimmedNote = input.note?.trim();
  const expense: SplitExpense = {
    id: input.id ?? makeSplitId('exp'),
    title,
    amount,
    category: input.category,
    paidById: input.paidById,
    splitMode: input.splitMode,
    participantIds:
      input.splitMode === 'exact' && normalizedExact
        ? Array.from(new Set(normalizedExact.filter((s) => s.amount > 0).map((s) => s.memberId)))
        : uniqueParticipants,
    ...(normalizedExact ? { exactShares: normalizedExact } : {}),
    dayKey: input.dayKey,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    createdAt: nowIso,
  };

  if (expense.participantIds.length === 0) {
    return { ok: false, trip, error: 'Select at least one participant.' };
  }

  return {
    ok: true,
    trip: {
      ...trip,
      expenses: [expense, ...trip.expenses],
      updatedAt: nowIso,
    },
  };
}

export function deleteExpenseFromTrip(
  trip: SplitTrip,
  expenseId: string,
  nowIso = new Date().toISOString(),
): SplitTrip {
  const nextExpenses = trip.expenses.filter((e) => e.id !== expenseId);
  if (nextExpenses.length === trip.expenses.length) return trip;
  return {
    ...trip,
    expenses: nextExpenses,
    updatedAt: nowIso,
  };
}

export function recordSettlement(
  trip: SplitTrip,
  fromId: string,
  toId: string,
  amount: number,
  dayKey: string,
  note?: string,
  nowIso = new Date().toISOString(),
): TripActionResult {
  const memberIds = new Set(trip.members.map((m) => m.id));
  if (!memberIds.has(fromId) || !memberIds.has(toId)) {
    return { ok: false, trip, error: 'Both members must belong to the trip.' };
  }
  if (fromId === toId) {
    return { ok: false, trip, error: 'Cannot settle a balance with yourself.' };
  }
  const rounded = roundMoney(amount);
  if (!Number.isFinite(amount) || rounded <= 0) {
    return { ok: false, trip, error: 'Settlement amount must be greater than 0.' };
  }
  const trimmedNote = note?.trim();
  const settlement: SplitSettlement = {
    id: makeSplitId('set'),
    fromId,
    toId,
    amount: rounded,
    dayKey,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    createdAt: nowIso,
  };
  return {
    ok: true,
    trip: {
      ...trip,
      settlements: [settlement, ...trip.settlements],
      updatedAt: nowIso,
    },
  };
}

export function computeTripBalances(trip: SplitTrip): TripBalanceReport {
  const paidCents = new Map<string, number>();
  const shareCents = new Map<string, number>();
  const settledOutCents = new Map<string, number>();
  const settledInCents = new Map<string, number>();

  for (const m of trip.members) {
    paidCents.set(m.id, 0);
    shareCents.set(m.id, 0);
    settledOutCents.set(m.id, 0);
    settledInCents.set(m.id, 0);
  }

  let totalSpentCents = 0;

  for (const exp of trip.expenses) {
    const expCents = toCents(exp.amount);
    if (expCents <= 0) continue;
    totalSpentCents += expCents;
    paidCents.set(exp.paidById, (paidCents.get(exp.paidById) ?? 0) + expCents);

    if (exp.splitMode === 'exact' && exp.exactShares && exp.exactShares.length > 0) {
      for (const s of exp.exactShares) {
        const sCents = toCents(s.amount);
        shareCents.set(s.memberId, (shareCents.get(s.memberId) ?? 0) + sCents);
      }
    } else if (exp.participantIds.length > 0) {
      const count = exp.participantIds.length;
      const base = Math.floor(expCents / count);
      const remainder = expCents - base * count;
      exp.participantIds.forEach((pid, idx) => {
        const piece = base + (idx < remainder ? 1 : 0);
        shareCents.set(pid, (shareCents.get(pid) ?? 0) + piece);
      });
    }
  }

  for (const s of trip.settlements) {
    const sCents = toCents(s.amount);
    if (sCents <= 0) continue;
    settledOutCents.set(s.fromId, (settledOutCents.get(s.fromId) ?? 0) + sCents);
    settledInCents.set(s.toId, (settledInCents.get(s.toId) ?? 0) + sCents);
  }

  const memberSummaries: MemberBalanceSummary[] = [];
  const creditors: Array<{ memberId: string; name: string; cents: number }> = [];
  const debtors: Array<{ memberId: string; name: string; cents: number }> = [];
  let myNet = 0;

  for (const m of trip.members) {
    const p = paidCents.get(m.id) ?? 0;
    const sh = shareCents.get(m.id) ?? 0;
    const sOut = settledOutCents.get(m.id) ?? 0;
    const sIn = settledInCents.get(m.id) ?? 0;
    const netCents = p - sh + sOut - sIn;
    const net = roundMoney(netCents / 100);
    if (m.isMe) myNet = net;

    memberSummaries.push({
      memberId: m.id,
      name: m.name,
      colorHex: m.colorHex,
      isMe: Boolean(m.isMe),
      paid: roundMoney(p / 100),
      share: roundMoney(sh / 100),
      settledOut: roundMoney(sOut / 100),
      settledIn: roundMoney(sIn / 100),
      net,
    });

    if (netCents > 0) {
      creditors.push({ memberId: m.id, name: m.name, cents: netCents });
    } else if (netCents < 0) {
      debtors.push({ memberId: m.id, name: m.name, cents: -netCents });
    }
  }

  // Greedy minimum-transfer debt simplification
  creditors.sort((a, b) => b.cents - a.cents);
  debtors.sort((a, b) => b.cents - a.cents);

  const transfers: DebtTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferCents = Math.min(debtor.cents, creditor.cents);
    if (transferCents >= 1) {
      transfers.push({
        fromId: debtor.memberId,
        fromName: debtor.name,
        toId: creditor.memberId,
        toName: creditor.name,
        amount: roundMoney(transferCents / 100),
      });
    }
    debtor.cents -= transferCents;
    creditor.cents -= transferCents;
    if (debtor.cents === 0) i += 1;
    if (creditor.cents === 0) j += 1;
  }

  return {
    totalSpent: roundMoney(totalSpentCents / 100),
    memberSummaries,
    transfers,
    myNet,
  };
}

export function formatTripShareSummary(trip: SplitTrip): string {
  const report = computeTripBalances(trip);
  const sym = trip.currencySymbol;
  const lines: string[] = [];

  lines.push(`*${trip.name}* — Expense Summary`);
  lines.push(`Total spent: ${formatMoney(sym, report.totalSpent)}`);
  lines.push('');
  lines.push('Balances:');

  for (const m of report.memberSummaries) {
    if (m.net > 0) {
      lines.push(`• ${m.name}: +${formatMoney(sym, m.net)} (gets back)`);
    } else if (m.net < 0) {
      lines.push(`• ${m.name}: -${formatMoney(sym, m.net)} (owes)`);
    } else {
      lines.push(`• ${m.name}: settled`);
    }
  }

  lines.push('');
  if (report.transfers.length === 0) {
    lines.push('All settled up!');
  } else {
    lines.push('Who owes whom:');
    for (const t of report.transfers) {
      lines.push(`• ${t.fromName} -> ${t.toName}: ${formatMoney(sym, t.amount)}`);
    }
  }

  return lines.join('\n');
}
