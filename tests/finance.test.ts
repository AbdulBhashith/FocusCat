import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatYearMonth,
  getMonthFastingCalendar,
  getMonthSalahCalendar,
  setFastEntry,
  setPrayerStatus,
  shiftYearMonth,
  togglePrayerSunnah,
  type DaySalahLog,
  type FastEntry,
} from '../src/domain/deen';
import {
  FINANCE_ACCOUNTS,
  FINANCE_CATEGORIES,
  FINANCE_CATEGORY_MAP,
  addFinanceTransaction,
  addRecurringBill,
  computeMonthFinanceSummary,
  createEmptyFinanceState,
  deleteFinanceTransaction,
  deleteRecurringBill,
  formatMonthFinanceReport,
  logRecurringBillForMonth,
  setCategoryBudget,
  setFinanceCurrency,
  setMonthlyBudget,
  updateFinanceTransaction,
} from '../src/domain/finance';

describe('monthly calendar helpers', () => {
  it('shifts year-months across year boundaries and formats month labels', () => {
    assert.equal(shiftYearMonth('2027-01', -1), '2026-12');
    assert.equal(shiftYearMonth('2026-12', 1), '2027-01');
    assert.equal(shiftYearMonth('2027-03', -14), '2026-01');
    assert.equal(shiftYearMonth('2027-06', 0), '2027-06');

    assert.equal(formatYearMonth('2027-01'), 'January 2027');
    assert.equal(formatYearMonth('2026-12'), 'December 2026');
  });

  it('builds Salah monthly calendar with Sunday start, tones, and aggregates', () => {
    let salah: Record<string, DaySalahLog> = {};

    // 2027-01-01 is a Friday (getDay() === 5)
    // Day 1: all 5 prayed on time + 2 sunnah -> 'ontime'
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
      salah = setPrayerStatus(salah, '2027-01-01', p, 'prayed');
    }
    salah = togglePrayerSunnah(salah, '2027-01-01', 'fajr');
    salah = togglePrayerSunnah(salah, '2027-01-01', 'maghrib');

    // Day 2: 4 on time + 1 late -> 'late'
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib'] as const) {
      salah = setPrayerStatus(salah, '2027-01-02', p, 'prayed');
    }
    salah = setPrayerStatus(salah, '2027-01-02', 'isha', 'late');

    // Day 3: 3 prayed + 1 late + 1 qada -> 'qada' (qada takes priority!)
    for (const p of ['fajr', 'dhuhr', 'asr'] as const) {
      salah = setPrayerStatus(salah, '2027-01-03', p, 'prayed');
    }
    salah = setPrayerStatus(salah, '2027-01-03', 'maghrib', 'late');
    salah = setPrayerStatus(salah, '2027-01-03', 'isha', 'qada');

    // Day 4: 2 prayed -> 'partial'
    salah = setPrayerStatus(salah, '2027-01-04', 'fajr', 'prayed');
    salah = setPrayerStatus(salah, '2027-01-04', 'dhuhr', 'prayed');

    // Day 5: empty -> 'empty'
    // Other month ignored
    salah = setPrayerStatus(salah, '2026-12-31', 'fajr', 'prayed');

    const cal = getMonthSalahCalendar(salah, '2027-01', '2027-01-04');
    assert.equal(cal.yearMonth, '2027-01');
    assert.equal(cal.daysInMonth, 31);
    assert.equal(cal.leadingEmptyCells, 5);
    assert.equal(cal.cells.length, 36);
    assert.equal(cal.cells[0].dayKey, null);
    assert.equal(cal.cells[4].dayKey, null);

    const byDay = new Map(cal.cells.filter((c) => c.dayKey).map((c) => [c.dayNumber, c]));
    assert.equal(byDay.get(1)?.tone, 'ontime');
    assert.equal(byDay.get(1)?.prayedCount, 5);
    assert.equal(byDay.get(2)?.tone, 'late');
    assert.equal(byDay.get(2)?.lateCount, 1);
    assert.equal(byDay.get(3)?.tone, 'qada');
    assert.equal(byDay.get(3)?.qadaCount, 1);
    assert.equal(byDay.get(4)?.tone, 'partial');
    assert.equal(byDay.get(4)?.isToday, true);
    assert.equal(byDay.get(4)?.isFuture, false);
    assert.equal(byDay.get(5)?.tone, 'empty');
    assert.equal(byDay.get(5)?.isFuture, true);

    assert.equal(cal.onTimePrayers, 14);
    assert.equal(cal.latePrayers, 2);
    assert.equal(cal.qadaPrayers, 1);
    assert.equal(cal.sunnahCount, 2);
    assert.equal(cal.completeOnTimeDays, 1);
    assert.equal(cal.completeAnyDays, 2);
  });

  it('builds Fasting monthly calendar with counts and byType breakdown', () => {
    let fasting: Record<string, FastEntry> = {};
    fasting = setFastEntry(fasting, '2027-01-04', { type: 'sunnah_mon_thu', status: 'fasted', note: 'Monday fast' });
    fasting = setFastEntry(fasting, '2027-01-07', { type: 'sunnah_mon_thu', status: 'fasted' });
    fasting = setFastEntry(fasting, '2027-01-13', { type: 'ayyam_al_beed', status: 'fasted' });
    fasting = setFastEntry(fasting, '2027-01-14', { type: 'qada', status: 'intention' });
    fasting = setFastEntry(fasting, '2026-12-20', { type: 'nafl', status: 'fasted' });

    const cal = getMonthFastingCalendar(fasting, '2027-01', '2027-01-13');
    assert.equal(cal.yearMonth, '2027-01');
    assert.equal(cal.daysInMonth, 31);
    assert.equal(cal.leadingEmptyCells, 5);
    assert.equal(cal.fastedDays, 3);
    assert.equal(cal.intentionDays, 1);
    assert.deepEqual(cal.byType, {
      sunnah_mon_thu: 2,
      ayyam_al_beed: 1,
    });

    const day4 = cal.cells.find((c) => c.dayKey === '2027-01-04');
    assert.equal(day4?.status, 'fasted');
    assert.equal(day4?.type, 'sunnah_mon_thu');
    assert.equal(day4?.note, 'Monday fast');

    const day14 = cal.cells.find((c) => c.dayKey === '2027-01-14');
    assert.equal(day14?.status, 'intention');
    assert.equal(day14?.isFuture, true);
  });
});

describe('finance domain', () => {
  it('exposes all 17 categories and 3 accounts', () => {
    assert.equal(FINANCE_CATEGORIES.length, 17);
    assert.equal(FINANCE_CATEGORIES.filter((c) => c.type === 'income').length, 6);
    assert.equal(FINANCE_CATEGORIES.filter((c) => c.type === 'expense').length, 11);
    assert.equal(FINANCE_CATEGORY_MAP.food.label, 'Food & Dining');
    assert.equal(FINANCE_ACCOUNTS.length, 3);
  });

  it('supports transaction CRUD and validates positive amounts', () => {
    let state = createEmptyFinanceState('₹');

    const bad = addFinanceTransaction(state, {
      type: 'expense',
      amount: 0,
      categoryId: 'food',
      account: 'cash',
      title: 'Zero meal',
      dayKey: '2027-01-05',
    });
    assert.equal(bad.ok, false);
    assert.equal(state.transactions.length, 0);

    const added = addFinanceTransaction(state, {
      type: 'expense',
      amount: 245.556,
      categoryId: 'food',
      account: 'card',
      title: '  Cafe Lunch  ',
      note: '  with Sam  ',
      dayKey: '2027-01-05',
    });
    assert.equal(added.ok, true);
    assert.ok(added.transaction);
    assert.equal(added.transaction.amount, 245.56);
    assert.equal(added.transaction.title, 'Cafe Lunch');
    assert.equal(added.transaction.note, 'with Sam');
    state = added.state;

    state = updateFinanceTransaction(state, added.transaction.id, {
      amount: 300,
      title: 'Dinner',
      account: 'bank',
    });
    assert.equal(state.transactions[0].amount, 300);
    assert.equal(state.transactions[0].title, 'Dinner');
    assert.equal(state.transactions[0].account, 'bank');

    state = deleteFinanceTransaction(state, added.transaction.id);
    assert.equal(state.transactions.length, 0);
  });

  it('computes monthly summary, account balances, category breakdown, and budgets', () => {
    let state = createEmptyFinanceState('₹');
    state = setMonthlyBudget(state, 1000);
    state = setCategoryBudget(state, 'food', 300);
    state = setCategoryBudget(state, 'rent', 500);

    // Prior month transaction (affects all-time balance & accountBalances, not Jan summary)
    state = addFinanceTransaction(state, {
      type: 'income',
      amount: 500,
      categoryId: 'bonus',
      account: 'bank',
      title: 'Dec bonus',
      dayKey: '2026-12-28',
    }).state;

    // Jan income & expenses
    state = addFinanceTransaction(state, {
      type: 'income',
      amount: 2000,
      categoryId: 'salary',
      account: 'bank',
      title: 'Salary',
      dayKey: '2027-01-01',
    }).state;
    state = addFinanceTransaction(state, {
      type: 'expense',
      amount: 400,
      categoryId: 'food',
      account: 'cash',
      title: 'Restaurants',
      dayKey: '2027-01-03',
    }).state;
    state = addFinanceTransaction(state, {
      type: 'expense',
      amount: 800,
      categoryId: 'rent',
      account: 'card',
      title: 'Apartment',
      dayKey: '2027-01-02',
    }).state;

    const summary = computeMonthFinanceSummary(state, '2027-01');
    assert.equal(summary.income, 2000);
    assert.equal(summary.expense, 1200);
    assert.equal(summary.net, 800);
    assert.equal(summary.savingsRate, 40);
    assert.equal(summary.allTimeBalance, 1300);
    assert.equal(summary.txCount, 3);
    assert.deepEqual(summary.accountBalances, {
      cash: -400,
      bank: 2500,
      card: -800,
    });

    assert.ok(summary.budgetStatus);
    assert.equal(summary.budgetStatus.budget, 1000);
    assert.equal(summary.budgetStatus.spent, 1200);
    assert.equal(summary.budgetStatus.remaining, -200);
    assert.equal(summary.budgetStatus.pct, 120);
    assert.equal(summary.budgetStatus.isOver, true);

    assert.equal(summary.categoryBreakdown.length, 2);
    assert.equal(summary.categoryBreakdown[0].categoryId, 'rent');
    assert.equal(summary.categoryBreakdown[0].pctOfExpense, 67);
    assert.equal(summary.categoryBreakdown[0].budgetPct, 160);
    assert.equal(summary.categoryBreakdown[1].categoryId, 'food');
    assert.equal(summary.categoryBreakdown[1].pctOfExpense, 33);
    assert.equal(summary.categoryBreakdown[1].budgetPct, 133);

    const report = formatMonthFinanceReport(state, '2027-01');
    assert.match(report, /January 2027/);
    assert.match(report, /Income: ₹2000/);
    assert.match(report, /Expense: ₹1200/);
    assert.match(report, /Savings Rate: 40%/);
    assert.match(report, /Over by ₹200/);
    assert.match(report, /Rent & Housing: ₹800 \(67%\)/);

    // Null savings rate when income is zero
    const emptySummary = computeMonthFinanceSummary(createEmptyFinanceState('₹'), '2027-01');
    assert.equal(emptySummary.savingsRate, null);
    assert.equal(emptySummary.budgetStatus, null);
  });

  it('handles recurring bills, clamped due dates, duplicate-month guard, and deletion', () => {
    let state = setFinanceCurrency(createEmptyFinanceState('₹'), '$');
    assert.equal(state.currencySymbol, '$');

    const addedBill = addRecurringBill(state, {
      title: 'Internet',
      type: 'expense',
      amount: 49.99,
      categoryId: 'bills',
      account: 'card',
      dueDayOfMonth: 31,
    });
    assert.equal(addedBill.ok, true);
    assert.ok(addedBill.bill);
    state = addedBill.state;

    // Feb 2027 has 28 days -> clamped to 2027-02-28
    const logged = logRecurringBillForMonth(state, addedBill.bill.id, '2027-02', '2027-02-10');
    assert.equal(logged.ok, true);
    assert.equal(logged.transaction?.dayKey, '2027-02-28');
    assert.equal(logged.state.recurringBills[0].lastLoggedMonth, '2027-02');
    state = logged.state;

    // Duplicate log in same month is refused
    const duplicate = logRecurringBillForMonth(state, addedBill.bill.id, '2027-02', '2027-02-15');
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.state.transactions.length, 1);

    // Next month works cleanly
    const nextMonth = logRecurringBillForMonth(state, addedBill.bill.id, '2027-03', '2027-03-01');
    assert.equal(nextMonth.ok, true);
    assert.equal(nextMonth.transaction?.dayKey, '2027-03-31');
    state = nextMonth.state;

    state = deleteRecurringBill(state, addedBill.bill.id);
    assert.equal(state.recurringBills.length, 0);
  });
});
