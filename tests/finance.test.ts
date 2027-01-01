import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatYearMonth,
  getDefaultFastTypeForDay,
  getMonthFastingCalendar,
  getMonthSalahCalendar,
  getPrayerMetaForDay,
  isFridayDayKey,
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
  SAVINGS_GOAL_COLORS,
  SAVINGS_STARTER_GOALS,
  addDebtRecord,
  addFinanceTransaction,
  addRecurringBill,
  addSavingsGoal,
  computeDebtSummary,
  computeMonthFinanceSummary,
  computeSavingsSummary,
  createEmptyFinanceState,
  deleteDebtRecord,
  deleteFinanceTransaction,
  deleteRecurringBill,
  deleteSavingsGoal,
  formatMonthFinanceReport,
  logRecurringBillForMonth,
  recordDebtPayment,
  recordSavingsMove,
  reopenDebt,
  setCategoryBudget,
  setFinanceCurrency,
  setMonthlyBudget,
  settleDebtFull,
  syncDueRecurringBills,
  updateFinanceTransaction,
  updateSavingsGoal,
  type FinanceState,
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

  it('detects Friday Jumuah metadata and day-aware default fast types', () => {
    // 2027-01-01 is Friday, 2026-12-31 is Thursday
    assert.equal(isFridayDayKey('2027-01-01'), true);
    assert.equal(isFridayDayKey('2026-12-31'), false);

    assert.deepEqual(getPrayerMetaForDay('dhuhr', '2027-01-01'), {
      name: 'dhuhr',
      label: "Jumu'ah",
      arabic: 'جمعة',
      hint: 'Friday congregational prayer',
    });

    const thursdayDhuhr = getPrayerMetaForDay('dhuhr', '2026-12-31');
    assert.equal(thursdayDhuhr.name, 'dhuhr');
    assert.equal(thursdayDhuhr.label, 'Dhuhr');
    assert.equal(thursdayDhuhr.arabic, 'الظهر');

    // Non-dhuhr prayers remain unchanged on Friday
    assert.equal(getPrayerMetaForDay('fajr', '2027-01-01').label, 'Fajr');

    // 2027-01-04 Mon, 2027-01-05 Tue, 2027-01-07 Thu
    assert.equal(getDefaultFastTypeForDay('2027-01-04'), 'sunnah_mon_thu');
    assert.equal(getDefaultFastTypeForDay('2027-01-07'), 'sunnah_mon_thu');
    assert.equal(getDefaultFastTypeForDay('2027-01-05'), 'nafl');
  });
});

describe('finance domain', () => {
  it('exposes all 18 categories and 3 accounts including Loan / EMI', () => {
    assert.equal(FINANCE_CATEGORIES.length, 18);
    assert.equal(FINANCE_CATEGORIES.filter((c) => c.type === 'income').length, 6);
    assert.equal(FINANCE_CATEGORIES.filter((c) => c.type === 'expense').length, 12);
    assert.equal(FINANCE_CATEGORY_MAP.food.label, 'Food & Dining');
    assert.equal(FINANCE_CATEGORY_MAP.loan.label, 'Loan / EMI');
    assert.equal(FINANCE_CATEGORY_MAP.loan.type, 'expense');
    assert.equal(FINANCE_CATEGORY_MAP.loan.colorHex, '#9E8CC8');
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

  it('defaults debts to [] for backwards compatibility', () => {
    const empty = createEmptyFinanceState('₹');
    assert.deepEqual(empty.debts, []);

    const summary = computeDebtSummary(empty.debts);
    assert.equal(summary.totalOwedToMe, 0);
    assert.equal(summary.totalIOwe, 0);
    assert.equal(summary.netDebt, 0);
    assert.deepEqual(summary.openOwedToMe, []);
    assert.deepEqual(summary.openIOwe, []);
    assert.deepEqual(summary.settledDebts, []);
    assert.deepEqual(summary.byPerson, []);
  });

  it('adds owed_to_me and i_owe records and rejects invalid input', () => {
    let state = createEmptyFinanceState('₹');

    const emptyName = addDebtRecord(state, {
      direction: 'owed_to_me',
      personName: '   ',
      amount: 100,
      dayKey: '2027-01-10',
    });
    assert.equal(emptyName.ok, false);
    assert.equal(state.debts.length, 0);

    const zeroAmt = addDebtRecord(state, {
      direction: 'i_owe',
      personName: 'Ali',
      amount: 0,
      dayKey: '2027-01-10',
    });
    assert.equal(zeroAmt.ok, false);

    const negAmt = addDebtRecord(state, {
      direction: 'i_owe',
      personName: 'Ali',
      amount: -50,
      dayKey: '2027-01-10',
    });
    assert.equal(negAmt.ok, false);

    const lent = addDebtRecord(
      state,
      {
        direction: 'owed_to_me',
        personName: '  Ali  ',
        amount: 250.556,
        reason: '  Lunch split  ',
        dayKey: '2027-01-10',
        dueDayKey: '2027-01-20',
        note: '  pay back Friday  ',
      },
      '2027-01-10T10:00:00.000Z',
    );
    assert.equal(lent.ok, true);
    assert.ok(lent.debt);
    assert.equal(lent.debt.personName, 'Ali');
    assert.equal(lent.debt.amount, 250.56);
    assert.equal(lent.debt.paidAmount, 0);
    assert.equal(lent.debt.reason, 'Lunch split');
    assert.equal(lent.debt.note, 'pay back Friday');
    assert.equal(lent.debt.dueDayKey, '2027-01-20');
    assert.equal(lent.debt.settled, false);
    assert.equal(lent.debt.settledAt, null);
    state = lent.state;

    const borrowed = addDebtRecord(
      state,
      {
        direction: 'i_owe',
        personName: 'Sara',
        amount: 120,
        reason: 'Cab fare',
        dayKey: '2027-01-11',
      },
      '2027-01-11T10:00:00.000Z',
    );
    assert.equal(borrowed.ok, true);
    state = borrowed.state;

    assert.equal(state.debts.length, 2);
  });

  it('tracks partial repayments without float drift, full settlements, reopen, and delete', () => {
    let state = createEmptyFinanceState('₹');
    const added = addDebtRecord(
      state,
      {
        direction: 'owed_to_me',
        personName: 'Zaid',
        amount: 0.3,
        reason: 'Coffee',
        dayKey: '2027-01-05',
      },
      '2027-01-05T09:00:00.000Z',
    );
    assert.ok(added.debt);
    const id = added.debt.id;
    state = added.state;

    const badPay = recordDebtPayment(state, id, 0);
    assert.equal(badPay.ok, false);

    // 0.1 paid on 0.3 leaves exactly 0.2 remaining (no float drift)
    const pay1 = recordDebtPayment(state, id, 0.1, '2027-01-06T09:00:00.000Z');
    assert.equal(pay1.ok, true);
    assert.equal(pay1.debt?.paidAmount, 0.1);
    assert.equal(pay1.debt?.settled, false);
    state = pay1.state;

    let summary = computeDebtSummary(state.debts);
    assert.equal(summary.totalOwedToMe, 0.2);
    assert.equal(summary.openOwedToMe.length, 1);
    assert.equal(summary.settledDebts.length, 0);

    // Overpayment caps at amount and settles
    const pay2 = recordDebtPayment(state, id, 0.5, '2027-01-07T09:00:00.000Z');
    assert.equal(pay2.ok, true);
    assert.equal(pay2.debt?.paidAmount, 0.3);
    assert.equal(pay2.debt?.settled, true);
    assert.equal(pay2.debt?.settledAt, '2027-01-07T09:00:00.000Z');
    state = pay2.state;

    summary = computeDebtSummary(state.debts);
    assert.equal(summary.totalOwedToMe, 0);
    assert.equal(summary.openOwedToMe.length, 0);
    assert.equal(summary.settledDebts.length, 1);

    // Reopen resets paidAmount to 0 when it was paid in full
    state = reopenDebt(state, id);
    assert.equal(state.debts[0].settled, false);
    assert.equal(state.debts[0].settledAt, null);
    assert.equal(state.debts[0].paidAmount, 0);

    // Settle in full via settleDebtFull
    state = settleDebtFull(state, id, '2027-01-08T12:00:00.000Z');
    assert.equal(state.debts[0].settled, true);
    assert.equal(state.debts[0].paidAmount, 0.3);
    assert.equal(state.debts[0].settledAt, '2027-01-08T12:00:00.000Z');

    summary = computeDebtSummary(state.debts);
    assert.equal(summary.totalOwedToMe, 0);
    assert.equal(summary.settledDebts.length, 1);

    // Delete removes the record
    state = deleteDebtRecord(state, id);
    assert.equal(state.debts.length, 0);
  });

  it('groups case-insensitively per person and computes net balances sorted by |net|', () => {
    let state = createEmptyFinanceState('₹');

    state = addDebtRecord(state, {
      direction: 'owed_to_me',
      personName: 'Ali',
      amount: 500,
      reason: 'Concert ticket',
      dayKey: '2027-01-10',
      dueDayKey: '2027-01-25',
    }).state;

    state = addDebtRecord(state, {
      direction: 'i_owe',
      personName: 'ali',
      amount: 150,
      reason: 'Dinner',
      dayKey: '2027-01-11',
    }).state;

    state = addDebtRecord(state, {
      direction: 'i_owe',
      personName: 'Omar',
      amount: 600,
      reason: 'Hotel',
      dayKey: '2027-01-09',
      dueDayKey: '2027-01-15',
    }).state;

    // Settled entry for Ali should NOT affect open totals or byPerson
    const settledAdded = addDebtRecord(state, {
      direction: 'owed_to_me',
      personName: 'ALI',
      amount: 999,
      dayKey: '2027-01-01',
    });
    assert.ok(settledAdded.debt);
    state = settleDebtFull(settledAdded.state, settledAdded.debt.id, '2027-01-02T00:00:00.000Z');

    const summary = computeDebtSummary(state.debts);
    assert.equal(summary.totalOwedToMe, 500);
    assert.equal(summary.totalIOwe, 750);
    assert.equal(summary.netDebt, -250);
    assert.equal(summary.openOwedToMe.length, 1);
    assert.equal(summary.openIOwe.length, 2);
    // Due-soonest openIOwe first: Omar (due 2027-01-15) before ali (no due date)
    assert.equal(summary.openIOwe[0].personName, 'Omar');
    assert.equal(summary.openIOwe[1].personName, 'ali');
    assert.equal(summary.settledDebts.length, 1);

    assert.equal(summary.byPerson.length, 2);
    // Sorted by |net| desc: Omar (-600) before Ali (+350)
    assert.equal(summary.byPerson[0].personKey, 'omar');
    assert.equal(summary.byPerson[0].personName, 'Omar');
    assert.equal(summary.byPerson[0].owedToMe, 0);
    assert.equal(summary.byPerson[0].iOwe, 600);
    assert.equal(summary.byPerson[0].net, -600);
    assert.equal(summary.byPerson[0].openCount, 1);

    assert.equal(summary.byPerson[1].personKey, 'ali');
    assert.equal(summary.byPerson[1].owedToMe, 500);
    assert.equal(summary.byPerson[1].iOwe, 150);
    assert.equal(summary.byPerson[1].net, 350);
    assert.equal(summary.byPerson[1].openCount, 2);
  });

  it('auto-syncs owed_to_me lending, partial repayment with overpayment cap, and cascade delete', () => {
    let state = createEmptyFinanceState('₹');

    const lent = addDebtRecord(
      state,
      {
        direction: 'owed_to_me',
        personName: 'Rayan',
        amount: 500,
        reason: 'Concert tickets',
        dayKey: '2027-01-10',
        account: 'cash',
      },
      '2027-01-10T09:00:00.000Z',
    );
    assert.equal(lent.ok, true);
    assert.ok(lent.debt);
    assert.equal(lent.debt.syncToFinance, true);
    state = lent.state;

    // Lending creates a matching expense transaction linked to the debt
    assert.equal(state.transactions.length, 1);
    const lendTx = state.transactions[0];
    assert.equal(lendTx.type, 'expense');
    assert.equal(lendTx.categoryId, 'expense_other');
    assert.equal(lendTx.amount, 500);
    assert.equal(lendTx.account, 'cash');
    assert.equal(lendTx.dayKey, '2027-01-10');
    assert.equal(lendTx.title, 'Lent to Rayan • Concert tickets');
    assert.equal(lendTx.linkedDebtId, lent.debt.id);

    // Partial repayment creates an income transaction for the exact applied amount
    const pay1 = recordDebtPayment(
      state,
      lent.debt.id,
      200,
      '2027-01-12T10:00:00.000Z',
      { account: 'bank', dayKey: '2027-01-12' },
    );
    assert.equal(pay1.ok, true);
    state = pay1.state;
    assert.equal(state.transactions.length, 2);
    const pay1Tx = state.transactions[0];
    assert.equal(pay1Tx.type, 'income');
    assert.equal(pay1Tx.categoryId, 'income_other');
    assert.equal(pay1Tx.amount, 200);
    assert.equal(pay1Tx.account, 'bank');
    assert.equal(pay1Tx.dayKey, '2027-01-12');
    assert.equal(pay1Tx.title, 'Rayan repaid you • Concert tickets');
    assert.equal(pay1Tx.linkedDebtId, lent.debt.id);

    // Overpayment caps applied amount to remaining 300 (never logs 999)
    const pay2 = recordDebtPayment(
      state,
      lent.debt.id,
      999,
      '2027-01-15T10:00:00.000Z',
    );
    assert.equal(pay2.ok, true);
    assert.equal(pay2.debt?.settled, true);
    state = pay2.state;
    assert.equal(state.transactions.length, 3);
    const pay2Tx = state.transactions[0];
    assert.equal(pay2Tx.type, 'income');
    assert.equal(pay2Tx.amount, 300);
    assert.equal(pay2Tx.account, 'bank');
    assert.equal(pay2Tx.dayKey, '2027-01-15');
    assert.equal(pay2Tx.linkedDebtId, lent.debt.id);

    // Add an unrelated transaction to confirm deleteDebtRecord only removes linked txs
    state = addFinanceTransaction(state, {
      type: 'expense',
      amount: 50,
      categoryId: 'food',
      account: 'cash',
      title: 'Snacks',
      dayKey: '2027-01-15',
    }).state;
    assert.equal(state.transactions.length, 4);

    state = deleteDebtRecord(state, lent.debt.id);
    assert.equal(state.debts.length, 0);
    assert.equal(state.transactions.length, 1);
    assert.equal(state.transactions[0].title, 'Snacks');
  });

  it('auto-syncs i_owe borrowing and settleDebtFull without double logging', () => {
    let state = createEmptyFinanceState('₹');

    const borrowed = addDebtRecord(
      state,
      {
        direction: 'i_owe',
        personName: 'Bilal',
        amount: 400,
        dayKey: '2027-01-05',
      },
      '2027-01-05T08:00:00.000Z',
    );
    assert.equal(borrowed.ok, true);
    assert.ok(borrowed.debt);
    state = borrowed.state;

    // Borrowing creates a matching income transaction on default 'bank' account
    assert.equal(state.transactions.length, 1);
    assert.equal(state.transactions[0].type, 'income');
    assert.equal(state.transactions[0].categoryId, 'income_other');
    assert.equal(state.transactions[0].amount, 400);
    assert.equal(state.transactions[0].account, 'bank');
    assert.equal(state.transactions[0].title, 'Borrowed from Bilal');
    assert.equal(state.transactions[0].linkedDebtId, borrowed.debt.id);

    // Partial repayment of 150 leaves 250 remaining
    state = recordDebtPayment(
      state,
      borrowed.debt.id,
      150,
      '2027-01-07T08:00:00.000Z',
      { account: 'card', dayKey: '2027-01-07' },
    ).state;
    assert.equal(state.transactions.length, 2);
    assert.equal(state.transactions[0].type, 'expense');
    assert.equal(state.transactions[0].amount, 150);
    assert.equal(state.transactions[0].title, 'Repaid Bilal');

    // settleDebtFull logs only the remaining 250 as an expense
    state = settleDebtFull(
      state,
      borrowed.debt.id,
      '2027-01-10T08:00:00.000Z',
      { account: 'cash', dayKey: '2027-01-10' },
    );
    assert.equal(state.transactions.length, 3);
    assert.equal(state.transactions[0].type, 'expense');
    assert.equal(state.transactions[0].categoryId, 'expense_other');
    assert.equal(state.transactions[0].amount, 250);
    assert.equal(state.transactions[0].account, 'cash');
    assert.equal(state.transactions[0].dayKey, '2027-01-10');
    assert.equal(state.transactions[0].title, 'Repaid Bilal');
    assert.equal(state.transactions[0].linkedDebtId, borrowed.debt.id);

    // Calling settleDebtFull a second time does NOT create a duplicate transaction
    state = settleDebtFull(state, borrowed.debt.id, '2027-01-11T08:00:00.000Z');
    assert.equal(state.transactions.length, 3);
  });

  it('respects syncToFinance: false and leaves transactions untouched', () => {
    let state = createEmptyFinanceState('₹');

    const added = addDebtRecord(state, {
      direction: 'owed_to_me',
      personName: 'Hina',
      amount: 1000,
      reason: 'Old loan',
      dayKey: '2027-01-01',
      syncToFinance: false,
    });
    assert.equal(added.ok, true);
    assert.ok(added.debt);
    assert.equal(added.debt.syncToFinance, false);
    state = added.state;
    assert.equal(state.transactions.length, 0);

    state = recordDebtPayment(state, added.debt.id, 400, '2027-01-05T00:00:00.000Z').state;
    assert.equal(state.transactions.length, 0);

    state = settleDebtFull(state, added.debt.id, '2027-01-06T00:00:00.000Z');
    assert.equal(state.debts[0].settled, true);
    assert.equal(state.transactions.length, 0);
  });

  it('syncDueRecurringBills auto-logs due bills once, skips future bills, and is idempotent', () => {
    let state = createEmptyFinanceState('₹');

    const due1 = addRecurringBill(state, {
      title: 'Rent',
      type: 'expense',
      amount: 12000,
      categoryId: 'rent',
      account: 'bank',
      dueDayOfMonth: 1,
    });
    const due2 = addRecurringBill(due1.state, {
      title: 'Music',
      type: 'expense',
      amount: 199,
      categoryId: 'entertainment',
      account: 'card',
      dueDayOfMonth: 10,
    });
    const future = addRecurringBill(due2.state, {
      title: 'Gym',
      type: 'expense',
      amount: 1500,
      categoryId: 'health',
      account: 'card',
      dueDayOfMonth: 25,
    });
    state = future.state;
    assert.equal(state.transactions.length, 0);

    // On 2027-01-10: Rent (1st) and Music (10th) are due; Gym (25th) is skipped
    const sync1 = syncDueRecurringBills(state, '2027-01-10', '2027-01-10T09:00:00.000Z');
    assert.equal(sync1.loggedCount, 2);
    assert.equal(sync1.state.transactions.length, 2);
    const rentTx = sync1.state.transactions.find((t) => t.title === 'Rent');
    const musicTx = sync1.state.transactions.find((t) => t.title === 'Music');
    assert.equal(rentTx?.linkedBillId, due1.bill?.id);
    assert.equal(musicTx?.linkedBillId, due2.bill?.id);
    assert.equal(sync1.state.recurringBills.find((b) => b.title === 'Gym')?.lastLoggedMonth, null);

    // Running again on the same month is strictly idempotent
    const sync2 = syncDueRecurringBills(sync1.state, '2027-01-12', '2027-01-12T09:00:00.000Z');
    assert.equal(sync2.loggedCount, 0);
    assert.equal(sync2.state.transactions.length, 2);
    assert.equal(sync2.state, sync1.state);

    // Once Feb 28 arrives, even a 31st-of-month bill is clamped and logged
    const clampedBill = addRecurringBill(sync2.state, {
      title: 'Broadband',
      type: 'expense',
      amount: 999,
      categoryId: 'bills',
      account: 'bank',
      dueDayOfMonth: 31,
    });
    const febSync = syncDueRecurringBills(clampedBill.state, '2027-02-28', '2027-02-28T09:00:00.000Z');
    assert.equal(febSync.loggedCount, 4);
    const broadbandTx = febSync.state.transactions.find((t) => t.title === 'Broadband');
    assert.equal(broadbandTx?.dayKey, '2027-02-28');
    assert.equal(broadbandTx?.linkedBillId, clampedBill.bill?.id);
  });

  it('addRecurringBill auto-logs immediately when todayDayKey is on or after due day', () => {
    let state = createEmptyFinanceState('₹');

    // Due day 5 <= today 10 -> immediately logged
    const dueAdded = addRecurringBill(
      state,
      {
        title: 'Cloud Storage',
        type: 'expense',
        amount: 130,
        categoryId: 'bills',
        account: 'card',
        dueDayOfMonth: 5,
      },
      '2027-01-10T12:00:00.000Z',
      '2027-01-10',
    );
    assert.equal(dueAdded.ok, true);
    assert.equal(dueAdded.bill?.lastLoggedMonth, '2027-01');
    state = dueAdded.state;
    assert.equal(state.transactions.length, 1);
    assert.equal(state.transactions[0].linkedBillId, dueAdded.bill?.id);
    assert.equal(state.transactions[0].dayKey, '2027-01-05');

    // Due day 20 > today 10 -> NOT logged yet
    const futureAdded = addRecurringBill(
      state,
      {
        title: 'Phone Plan',
        type: 'expense',
        amount: 399,
        categoryId: 'bills',
        account: 'bank',
        dueDayOfMonth: 20,
      },
      '2027-01-10T12:00:00.000Z',
      '2027-01-10',
    );
    assert.equal(futureAdded.ok, true);
    assert.equal(futureAdded.bill?.lastLoggedMonth, null);
    assert.equal(futureAdded.state.transactions.length, 1);

    // autoLogIfDue: false disables immediate logging even when due
    const skipped = addRecurringBill(
      futureAdded.state,
      {
        title: 'Water',
        type: 'expense',
        amount: 250,
        categoryId: 'bills',
        account: 'cash',
        dueDayOfMonth: 2,
      },
      '2027-01-10T12:00:00.000Z',
      '2027-01-10',
      false,
    );
    assert.equal(skipped.ok, true);
    assert.equal(skipped.bill?.lastLoggedMonth, null);
    assert.equal(skipped.state.transactions.length, 1);
  });

  it('defaults savingsGoals to [] and exposes starter goals & colors', () => {
    const empty = createEmptyFinanceState('₹');
    assert.deepEqual(empty.savingsGoals, []);
    assert.equal(SAVINGS_GOAL_COLORS.length, 6);
    assert.deepEqual(
      SAVINGS_STARTER_GOALS.map((g) => g.name),
      ['Emergency Fund', 'New Phone', 'Travel', 'Gold'],
    );

    const summary = computeSavingsSummary(empty.savingsGoals, '2027-01');
    assert.deepEqual(summary, {
      totalSaved: 0,
      totalTarget: 0,
      overallPct: null,
      depositedThisMonth: 0,
      withdrawnThisMonth: 0,
      netThisMonth: 0,
      goalCount: 0,
    });

    // Legacy state object without savingsGoals still works cleanly
    const legacy = {
      currencySymbol: '₹',
      monthlyBudget: null,
      categoryBudgets: {},
      transactions: [],
      recurringBills: [],
      debts: [],
    } as unknown as FinanceState;
    const legacyAdd = addSavingsGoal(legacy, {
      name: 'Rainy Day',
      targetAmount: 1000,
    });
    assert.equal(legacyAdd.ok, true);
    assert.equal(legacyAdd.state.savingsGoals.length, 1);
  });

  it('addSavingsGoal handles initial deposits, validation, and never touches transactions', () => {
    let state = createEmptyFinanceState('₹');

    const emptyName = addSavingsGoal(state, { name: '   ' });
    assert.equal(emptyName.ok, false);
    assert.equal(state.savingsGoals.length, 0);

    const negativeInit = addSavingsGoal(state, {
      name: 'Bad Goal',
      initialAmount: -100,
    });
    assert.equal(negativeInit.ok, false);
    assert.equal(state.savingsGoals.length, 0);

    const withInit = addSavingsGoal(
      state,
      {
        name: '  Emergency Fund  ',
        targetAmount: 50000,
        initialAmount: 5000.556,
        note: '  6 months cushion  ',
        dayKey: '2027-01-05',
      },
      '2027-01-05T10:00:00.000Z',
    );
    assert.equal(withInit.ok, true);
    assert.ok(withInit.goal);
    assert.equal(withInit.goal.name, 'Emergency Fund');
    assert.equal(withInit.goal.targetAmount, 50000);
    assert.equal(withInit.goal.currentAmount, 5000.56);
    assert.equal(withInit.goal.note, '6 months cushion');
    assert.equal(withInit.goal.deposits.length, 1);
    assert.equal(withInit.goal.deposits[0].kind, 'deposit');
    assert.equal(withInit.goal.deposits[0].amount, 5000.56);
    assert.equal(withInit.goal.deposits[0].dayKey, '2027-01-05');
    assert.equal(withInit.state.transactions.length, 0);
    state = withInit.state;

    const withoutInit = addSavingsGoal(
      state,
      {
        name: 'Open Jar',
        targetAmount: 0,
      },
      '2027-01-06T10:00:00.000Z',
    );
    assert.equal(withoutInit.ok, true);
    assert.ok(withoutInit.goal);
    assert.equal(withoutInit.goal.targetAmount, null);
    assert.equal(withoutInit.goal.currentAmount, 0);
    assert.equal(withoutInit.goal.deposits.length, 0);
    assert.equal(withoutInit.state.transactions.length, 0);
  });

  it('recordSavingsMove supports deposit/withdraw without float drift and refuses overdraft', () => {
    let state = createEmptyFinanceState('₹');
    const created = addSavingsGoal(
      state,
      { name: 'Gold', targetAmount: 1, initialAmount: 0.1, dayKey: '2027-01-01' },
      '2027-01-01T09:00:00.000Z',
    );
    assert.ok(created.goal);
    const goalId = created.goal.id;
    state = created.state;

    const zeroAmt = recordSavingsMove(state, goalId, 'deposit', 0, '2027-01-02');
    assert.equal(zeroAmt.ok, false);
    const negAmt = recordSavingsMove(state, goalId, 'deposit', -5, '2027-01-02');
    assert.equal(negAmt.ok, false);
    const noDate = recordSavingsMove(state, goalId, 'deposit', 10, '  ');
    assert.equal(noDate.ok, false);
    const missingGoal = recordSavingsMove(state, 'missing', 'deposit', 10, '2027-01-02');
    assert.equal(missingGoal.ok, false);

    // 0.1 + 0.2 === 0.3 (exact cent math)
    const dep = recordSavingsMove(
      state,
      goalId,
      'deposit',
      0.2,
      '2027-01-03',
      '  Weekly drop  ',
      '2027-01-03T10:00:00.000Z',
    );
    assert.equal(dep.ok, true);
    assert.equal(dep.goal?.currentAmount, 0.3);
    assert.equal(dep.goal?.deposits[0].note, 'Weekly drop');
    state = dep.state;

    // Overdraft refused with exact message
    const overdraft = recordSavingsMove(state, goalId, 'withdraw', 0.31, '2027-01-04');
    assert.equal(overdraft.ok, false);
    assert.equal(overdraft.error, 'Cannot withdraw more than saved balance.');
    assert.equal(overdraft.state.savingsGoals[0].currentAmount, 0.3);

    // Valid withdraw of 0.1 leaves exactly 0.2
    const wd = recordSavingsMove(
      state,
      goalId,
      'withdraw',
      0.1,
      '2027-01-05',
      'Adjustment',
      '2027-01-05T10:00:00.000Z',
    );
    assert.equal(wd.ok, true);
    assert.equal(wd.goal?.currentAmount, 0.2);
    assert.equal(wd.goal?.deposits.length, 3);
    assert.equal(wd.state.transactions.length, 0);
  });

  it('keeps savings strictly separate from transactions, monthly expense, and budgetStatus', () => {
    let state = createEmptyFinanceState('₹');
    state = setMonthlyBudget(state, 1000);
    state = addFinanceTransaction(state, {
      type: 'income',
      amount: 5000,
      categoryId: 'salary',
      account: 'bank',
      title: 'Salary',
      dayKey: '2027-01-01',
    }).state;
    state = addFinanceTransaction(state, {
      type: 'expense',
      amount: 400,
      categoryId: 'loan',
      account: 'bank',
      title: 'Laptop EMI',
      dayKey: '2027-01-05',
    }).state;

    const before = computeMonthFinanceSummary(state, '2027-01');
    const txCountBefore = state.transactions.length;

    const goal = addSavingsGoal(state, {
      name: 'Travel',
      targetAmount: 25000,
      initialAmount: 3000,
      dayKey: '2027-01-06',
    });
    assert.ok(goal.goal);
    state = goal.state;
    state = recordSavingsMove(state, goal.goal.id, 'deposit', 2000, '2027-01-10').state;
    state = recordSavingsMove(state, goal.goal.id, 'withdraw', 500, '2027-01-12').state;

    const after = computeMonthFinanceSummary(state, '2027-01');
    assert.equal(state.transactions.length, txCountBefore);
    assert.equal(after.income, before.income);
    assert.equal(after.expense, before.expense);
    assert.equal(after.net, before.net);
    assert.equal(after.allTimeBalance, before.allTimeBalance);
    assert.deepEqual(after.accountBalances, before.accountBalances);
    assert.deepEqual(after.budgetStatus, before.budgetStatus);
    assert.equal(after.budgetStatus?.spent, 400);
    assert.equal(after.budgetStatus?.remaining, 600);
  });

  it('computes savings summary, updates goals, and deletes goals cleanly', () => {
    let state = createEmptyFinanceState('₹');

    // Goal 1: targeted, has Dec deposit + Jan deposit & withdraw
    const g1 = addSavingsGoal(state, {
      name: 'New Phone',
      targetAmount: 1000,
      initialAmount: 600,
      dayKey: '2026-12-20',
    });
    assert.ok(g1.goal);
    state = g1.state;
    state = recordSavingsMove(state, g1.goal.id, 'deposit', 500, '2027-01-04').state;
    state = recordSavingsMove(state, g1.goal.id, 'withdraw', 200, '2027-01-09').state;

    // Goal 2: no target (included in totalSaved, excluded from totalTarget)
    const g2 = addSavingsGoal(state, {
      name: 'Buffer',
      initialAmount: 300,
      dayKey: '2027-01-02',
    });
    assert.ok(g2.goal);
    state = g2.state;

    const janSummary = computeSavingsSummary(state.savingsGoals, '2027-01');
    assert.equal(janSummary.totalSaved, 1200);
    assert.equal(janSummary.totalTarget, 1000);
    // Capped at 100
    assert.equal(janSummary.overallPct, 100);
    assert.equal(janSummary.depositedThisMonth, 800);
    assert.equal(janSummary.withdrawnThisMonth, 200);
    assert.equal(janSummary.netThisMonth, 600);
    assert.equal(janSummary.goalCount, 2);

    const decSummary = computeSavingsSummary(state.savingsGoals, '2026-12');
    assert.equal(decSummary.depositedThisMonth, 600);
    assert.equal(decSummary.withdrawnThisMonth, 0);
    assert.equal(decSummary.netThisMonth, 600);

    // Update goal fields and clear note/target
    state = updateSavingsGoal(state, g1.goal.id, {
      name: '  Phone Upgrade  ',
      targetAmount: 2000,
      colorHex: '#E89B7C',
      note: 'Next sale',
    });
    const updatedG1 = state.savingsGoals.find((g) => g.id === g1.goal!.id);
    assert.equal(updatedG1?.name, 'Phone Upgrade');
    assert.equal(updatedG1?.targetAmount, 2000);
    assert.equal(updatedG1?.colorHex, '#E89B7C');
    assert.equal(updatedG1?.note, 'Next sale');

    state = updateSavingsGoal(state, g1.goal.id, {
      targetAmount: null,
      note: '   ',
    });
    const clearedG1 = state.savingsGoals.find((g) => g.id === g1.goal!.id);
    assert.equal(clearedG1?.targetAmount, null);
    assert.equal(clearedG1?.note, undefined);

    // When no goals have targets, overallPct is null
    const noTargetSummary = computeSavingsSummary(state.savingsGoals, '2027-01');
    assert.equal(noTargetSummary.totalTarget, 0);
    assert.equal(noTargetSummary.overallPct, null);

    // Delete goal without touching unknown goals or transactions
    assert.equal(deleteSavingsGoal(state, 'non-existent'), state);
    state = deleteSavingsGoal(state, g1.goal.id);
    assert.equal(state.savingsGoals.length, 1);
    assert.equal(state.savingsGoals[0].id, g2.goal.id);
  });
});
