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
  addDebtRecord,
  addFinanceTransaction,
  addRecurringBill,
  computeDebtSummary,
  computeMonthFinanceSummary,
  createEmptyFinanceState,
  deleteDebtRecord,
  deleteFinanceTransaction,
  deleteRecurringBill,
  formatMonthFinanceReport,
  logRecurringBillForMonth,
  recordDebtPayment,
  reopenDebt,
  setCategoryBudget,
  setFinanceCurrency,
  setMonthlyBudget,
  settleDebtFull,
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
});
