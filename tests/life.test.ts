import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DAILY_REFLECTIONS,
  FAST_TYPE_META,
  PRAYER_META,
  computeSalahStreak,
  createEmptyDaySalah,
  getDailyReflection,
  getDaySalahCount,
  getLast7DaysSalah,
  getMonthlyFastCount,
  getRandomReflection,
  getRecentFasts,
  getTotalFastCount,
  setFastEntry,
  setPrayerStatus,
  togglePrayerSunnah,
  type DaySalahLog,
  type FastEntry,
} from '../src/domain/deen';
import {
  clearCompletedTodos,
  createNote,
  createReminder,
  createTodo,
  daysBetweenDayKeys,
  deleteNote,
  deleteReminder,
  deleteTodo,
  duplicateNote,
  filterAndSortNotes,
  filterAndSortTodos,
  formatDayKey,
  getNextOccurrence,
  parseDayKey,
  sortUpcomingReminders,
  toggleNoteChecklistItem,
  toggleNotePin,
  toggleTodo,
  updateNote,
  updateReminder,
  updateTodo,
} from '../src/domain/notes';
import {
  SPLIT_CURRENCIES,
  addExpenseToTrip,
  addMemberToTrip,
  computeTripBalances,
  createTrip,
  deleteExpenseFromTrip,
  formatTripShareSummary,
  recordSettlement,
  removeMemberFromTrip,
  roundMoney,
} from '../src/domain/split';

describe('date helpers', () => {
  it('round-trips YYYY-MM-DD day keys and counts days accurately', () => {
    const d = parseDayKey('2026-03-15');
    assert.equal(formatDayKey(d), '2026-03-15');
    assert.equal(daysBetweenDayKeys('2026-03-10', '2026-03-15'), 5);
    assert.equal(daysBetweenDayKeys('2026-03-15', '2026-03-10'), -5);
    assert.equal(daysBetweenDayKeys('2024-02-28', '2024-03-01'), 2);
    assert.equal(daysBetweenDayKeys('2026-02-28', '2026-03-01'), 1);
  });
});

describe('notes domain', () => {
  it('creates, updates, pins, sorts, toggles checklist, searches, duplicates, and deletes notes', () => {
    const n1 = createNote(
      {
        id: 'n1',
        title: 'Groceries',
        body: 'Weekend market run',
        checklist: [{ id: 'c1', text: 'Oat milk', done: false }],
        color: 'sage',
        labels: ['Home', ' Errands '],
      },
      '2026-12-01T10:00:00.000Z',
    );
    const n2 = createNote(
      {
        id: 'n2',
        title: 'Reading list',
        body: 'Cozy fiction picks',
        color: 'lavender',
        labels: ['Books'],
      },
      '2026-12-02T10:00:00.000Z',
    );

    let notes = [n1, n2];
    // Newest updatedAt first when neither pinned
    assert.deepEqual(
      filterAndSortNotes(notes).map((n) => n.id),
      ['n2', 'n1'],
    );

    // Pin n1 -> floats to top
    notes = toggleNotePin(notes, 'n1', '2026-12-02T11:00:00.000Z');
    assert.deepEqual(
      filterAndSortNotes(notes).map((n) => n.id),
      ['n1', 'n2'],
    );

    // Toggle checklist item
    notes = toggleNoteChecklistItem(notes, 'n1', 'c1', '2026-12-02T12:00:00.000Z');
    assert.equal(notes.find((n) => n.id === 'n1')?.checklist[0].done, true);

    // Search matches title, body, checklist, and labels
    assert.deepEqual(
      filterAndSortNotes(notes, 'oat milk').map((n) => n.id),
      ['n1'],
    );
    assert.deepEqual(
      filterAndSortNotes(notes, 'fiction').map((n) => n.id),
      ['n2'],
    );
    assert.deepEqual(
      filterAndSortNotes(notes, 'errands').map((n) => n.id),
      ['n1'],
    );
    assert.deepEqual(
      filterAndSortNotes(notes, '', 'books').map((n) => n.id),
      ['n2'],
    );

    // Update note
    notes = updateNote(notes, 'n2', { color: 'peach', body: 'Sci-fi picks' }, '2026-12-03T10:00:00.000Z');
    assert.equal(notes.find((n) => n.id === 'n2')?.color, 'peach');
    assert.equal(notes.find((n) => n.id === 'n2')?.body, 'Sci-fi picks');

    // Duplicate creates fresh ids and unpinned copy
    notes = duplicateNote(notes, 'n1', '2026-12-04T10:00:00.000Z');
    assert.equal(notes.length, 3);
    const copy = notes.find((n) => n.id !== 'n1' && n.id !== 'n2')!;
    assert.equal(copy.pinned, false);
    assert.equal(copy.color, 'sage');
    assert.notEqual(copy.checklist[0].id, 'c1');
    assert.equal(copy.checklist[0].text, 'Oat milk');

    // Delete
    notes = deleteNote(notes, copy.id);
    assert.equal(notes.length, 2);
  });
});

describe('todos domain', () => {
  it('creates, toggles, sorts by done/priority/due/created, updates, deletes, and clears completed', () => {
    const tLow = createTodo(
      { id: 't1', title: 'Organize desk', priority: 'low', category: 'personal', dueDayKey: '2026-12-05' },
      '2026-12-01T08:00:00.000Z',
    );
    const tHighLater = createTodo(
      { id: 't2', title: 'Submit report', priority: 'high', category: 'work', dueDayKey: '2026-12-10' },
      '2026-12-01T09:00:00.000Z',
    );
    const tHighSoon = createTodo(
      { id: 't3', title: 'Pay rent', priority: 'high', category: 'errands', dueDayKey: '2026-12-03' },
      '2026-12-01T07:00:00.000Z',
    );
    const tMed = createTodo(
      { id: 't4', title: 'Read chapter 4', priority: 'medium', category: 'study' },
      '2026-12-01T10:00:00.000Z',
    );

    let todos = [tLow, tHighLater, tHighSoon, tMed];
    assert.deepEqual(
      filterAndSortTodos(todos, 'all').map((t) => t.id),
      ['t3', 't2', 't4', 't1'],
    );

    todos = toggleTodo(todos, 't3', '2026-12-01T12:00:00.000Z');
    assert.equal(todos.find((t) => t.id === 't3')?.done, true);
    assert.equal(todos.find((t) => t.id === 't3')?.completedAt, '2026-12-01T12:00:00.000Z');

    // Completed drops to end in 'all', hidden in 'active', shown in 'done'
    assert.deepEqual(
      filterAndSortTodos(todos, 'all').map((t) => t.id),
      ['t2', 't4', 't1', 't3'],
    );
    assert.deepEqual(
      filterAndSortTodos(todos, 'active').map((t) => t.id),
      ['t2', 't4', 't1'],
    );
    assert.deepEqual(
      filterAndSortTodos(todos, 'done').map((t) => t.id),
      ['t3'],
    );

    todos = updateTodo(todos, 't4', { priority: 'high', title: 'Read chapters 4-5' });
    assert.equal(todos.find((t) => t.id === 't4')?.priority, 'high');
    assert.equal(todos.find((t) => t.id === 't4')?.title, 'Read chapters 4-5');

    todos = clearCompletedTodos(todos);
    assert.equal(todos.length, 3);
    assert.equal(todos.some((t) => t.id === 't3'), false);

    todos = deleteTodo(todos, 't1');
    assert.equal(todos.length, 2);
  });
});

describe('reminders domain', () => {
  it('computes birthday/anniversary countdowns, yearly rollover, leap-year Feb 29, and one-time events', () => {
    const bdayUpcoming = createReminder({
      id: 'r1',
      title: 'Amina',
      type: 'birthday',
      dateKey: '1998-05-20',
      recurringYearly: true,
    });
    const bdayOcc = getNextOccurrence(bdayUpcoming, '2026-05-15');
    assert.equal(bdayOcc.nextDateKey, '2026-05-20');
    assert.equal(bdayOcc.daysUntil, 5);
    assert.equal(bdayOcc.ageOrYears, 28);
    assert.equal(bdayOcc.isToday, false);
    assert.match(bdayOcc.label, /28/);

    // Passed earlier this year -> rolls over to next year
    const annivPassed = createReminder({
      id: 'r2',
      title: 'Parents',
      type: 'anniversary',
      dateKey: '2001-01-10',
      recurringYearly: true,
    });
    const annivOcc = getNextOccurrence(annivPassed, '2026-05-15');
    assert.equal(annivOcc.nextDateKey, '2027-01-10');
    assert.equal(annivOcc.ageOrYears, 26);

    // Leap-year birthday Feb 29 rolls to Feb 28 in non-leap year, stays Feb 29 in leap year
    const leapBday = createReminder({
      id: 'r3',
      title: 'Omar',
      type: 'birthday',
      dateKey: '2000-02-29',
      recurringYearly: true,
    });
    const nonLeapOcc = getNextOccurrence(leapBday, '2026-02-20');
    assert.equal(nonLeapOcc.nextDateKey, '2026-02-28');
    assert.equal(nonLeapOcc.daysUntil, 8);
    assert.equal(nonLeapOcc.ageOrYears, 26);

    const leapOcc = getNextOccurrence(leapBday, '2028-02-29');
    assert.equal(leapOcc.nextDateKey, '2028-02-29');
    assert.equal(leapOcc.isToday, true);
    assert.equal(leapOcc.ageOrYears, 28);

    // One-time event in past stays negative daysUntil and sorts after upcoming
    const pastEvent = createReminder({
      id: 'r4',
      title: 'Concert',
      type: 'event',
      dateKey: '2026-05-01',
      recurringYearly: false,
    });
    const pastOcc = getNextOccurrence(pastEvent, '2026-05-15');
    assert.equal(pastOcc.daysUntil, -14);
    assert.equal(pastOcc.ageOrYears, null);

    let rems = [pastEvent, annivPassed, bdayUpcoming];
    assert.deepEqual(
      sortUpcomingReminders(rems, '2026-05-15').map((r) => r.id),
      ['r1', 'r2', 'r4'],
    );

    rems = updateReminder(rems, 'r4', { title: 'Jazz Night' });
    assert.equal(rems.find((r) => r.id === 'r4')?.title, 'Jazz Night');
    rems = deleteReminder(rems, 'r4');
    assert.equal(rems.length, 2);
  });
});

describe('deen domain', () => {
  it('provides 20 Quran verses and 15 Hadiths with deterministic daily selection and filters', () => {
    const quranCount = DAILY_REFLECTIONS.filter((r) => r.kind === 'quran').length;
    const hadithCount = DAILY_REFLECTIONS.filter((r) => r.kind === 'hadith').length;
    assert.equal(quranCount, 20);
    assert.equal(hadithCount, 15);

    const dailyA = getDailyReflection('2026-12-30', 'all');
    const dailyB = getDailyReflection('2026-12-30', 'all');
    assert.equal(dailyA.id, dailyB.id);

    assert.equal(getDailyReflection('2026-12-30', 'quran').kind, 'quran');
    assert.equal(getDailyReflection('2026-12-30', 'hadith').kind, 'hadith');

    const shuffled = getRandomReflection(dailyA.id, 'all', 7);
    assert.notEqual(shuffled.id, dailyA.id);
    const shuffledQuran = getRandomReflection('q-94-5-6', 'quran', 3);
    assert.equal(shuffledQuran.kind, 'quran');
    assert.notEqual(shuffledQuran.id, 'q-94-5-6');
  });

  it('tracks salah counts, sunnah toggles, yesterday-continuous streaks, and 7-day history', () => {
    assert.equal(PRAYER_META.length, 5);
    assert.equal(getDaySalahCount(createEmptyDaySalah()), 0);

    let salah: Record<string, DaySalahLog> = {};
    // Complete all 5 prayers on 2026-12-28 and 2026-12-29 (mix of prayed + late)
    for (const day of ['2026-12-28', '2026-12-29']) {
      for (const p of PRAYER_META) {
        salah = setPrayerStatus(
          salah,
          day,
          p.name,
          p.name === 'asr' ? 'late' : 'prayed',
        );
      }
    }
    // Yesterday (2026-12-29) complete, today (2026-12-30) still pending -> streak stays 2!
    assert.equal(computeSalahStreak(salah, '2026-12-30'), 2);

    // Complete 2026-12-30 too -> streak increments to 3
    for (const p of PRAYER_META) {
      salah = setPrayerStatus(salah, '2026-12-30', p.name, 'prayed');
    }
    assert.equal(computeSalahStreak(salah, '2026-12-30'), 3);

    // Qada does not count toward daily 5
    salah = setPrayerStatus(salah, '2026-12-30', 'isha', 'qada');
    assert.equal(getDaySalahCount(salah['2026-12-30']), 4);
    assert.equal(computeSalahStreak(salah, '2026-12-30'), 2);

    // Sunnah toggle
    salah = togglePrayerSunnah(salah, '2026-12-30', 'fajr');
    assert.equal(salah['2026-12-30'].fajr.sunnah, true);
    salah = togglePrayerSunnah(salah, '2026-12-30', 'fajr');
    assert.equal(salah['2026-12-30'].fajr.sunnah, false);

    // 7-day history ends on todayDayKey
    const last7 = getLast7DaysSalah(salah, '2026-12-30');
    assert.equal(last7.length, 7);
    assert.equal(last7[6].dayKey, '2026-12-30');
    assert.equal(last7[5].count, 5);
  });

  it('tracks fasting monthly/total counts and removes entries set to none', () => {
    assert.equal(FAST_TYPE_META.length, 5);
    let fasts: Record<string, FastEntry> = {};
    fasts = setFastEntry(fasts, '2026-11-10', { type: 'nafl', status: 'fasted' });
    fasts = setFastEntry(fasts, '2026-12-03', { type: 'sunnah_mon_thu', status: 'fasted' });
    fasts = setFastEntry(fasts, '2026-12-07', { type: 'sunnah_mon_thu', status: 'intention' });
    fasts = setFastEntry(fasts, '2026-12-10', { type: 'qada', status: 'fasted', note: 'Easy day' });

    assert.equal(getMonthlyFastCount(fasts, '2026-12'), 2);
    assert.equal(getTotalFastCount(fasts), 3);
    assert.equal(getRecentFasts(fasts, 2).length, 2);
    assert.equal(getRecentFasts(fasts, 2)[0].dayKey, '2026-12-10');

    fasts = setFastEntry(fasts, '2026-12-10', { status: 'none' });
    assert.equal(fasts['2026-12-10'], undefined);
    assert.equal(getTotalFastCount(fasts), 2);
  });
});

describe('split domain', () => {
  it('handles equal split penny rounding (100 / 3) with zero drift', () => {
    assert.ok(SPLIT_CURRENCIES.some((c) => c.code === 'INR' && c.symbol === '₹'));
    assert.equal(roundMoney(-0), 0);

    let trip = createTrip('Goa', '₹', ['Aisha', 'Zain'], '2026-12-01T10:00:00.000Z');
    const [me, aisha, zain] = trip.members;
    assert.equal(me.isMe, true);
    assert.equal(me.name, 'You');

    const added = addExpenseToTrip(trip, {
      title: 'Coffee',
      amount: 100,
      category: 'food',
      paidById: me.id,
      splitMode: 'equal',
      participantIds: [me.id, aisha.id, zain.id],
      dayKey: '2026-12-01',
    });
    assert.equal(added.ok, true);
    trip = added.trip;

    const report = computeTripBalances(trip);
    assert.equal(report.totalSpent, 100);
    const totalShares = roundMoney(report.memberSummaries.reduce((acc, m) => acc + m.share, 0));
    assert.equal(totalShares, 100);
    // First participant gets extra penny: 33.34, others 33.33
    assert.equal(report.memberSummaries[0].share, 33.34);
    assert.equal(report.memberSummaries[1].share, 33.33);
    assert.equal(report.memberSummaries[2].share, 33.33);
    assert.equal(report.myNet, 66.66);
    assert.equal(report.transfers.length, 2);
  });

  it('validates exact splits, simplifies debt transfers, settles to zero, and guards member removal', () => {
    let trip = createTrip('Weekend Roadtrip', '$', ['Maya', 'Leo', 'Sam']);
    const [me, maya, leo, sam] = trip.members;

    // Invalid exact split sum rejected
    const badExact = addExpenseToTrip(trip, {
      title: 'Dinner',
      amount: 100,
      category: 'food',
      paidById: me.id,
      splitMode: 'exact',
      participantIds: [me.id, maya.id],
      exactShares: [
        { memberId: me.id, amount: 40 },
        { memberId: maya.id, amount: 40 },
      ],
      dayKey: '2026-12-02',
    });
    assert.equal(badExact.ok, false);

    // Valid exact split accepted
    const goodExact = addExpenseToTrip(trip, {
      title: 'Hotel',
      amount: 120,
      category: 'stay',
      paidById: me.id,
      splitMode: 'exact',
      participantIds: [me.id, maya.id, leo.id],
      exactShares: [
        { memberId: me.id, amount: 40 },
        { memberId: maya.id, amount: 50 },
        { memberId: leo.id, amount: 30 },
      ],
      dayKey: '2026-12-02',
    });
    assert.equal(goodExact.ok, true);
    trip = goodExact.trip;

    // Cannot remove self or member with expenses, CAN remove unused member Sam
    assert.equal(removeMemberFromTrip(trip, me.id).ok, false);
    assert.equal(removeMemberFromTrip(trip, maya.id).ok, false);
    const removedSam = removeMemberFromTrip(trip, sam.id);
    assert.equal(removedSam.ok, true);
    trip = removedSam.trip;

    // Add member back & test multi-person minimum-transfer simplification
    trip = addMemberToTrip(trip, 'Noah').trip;
    const noah = trip.members.find((m) => m.name === 'Noah')!;
    trip = addExpenseToTrip(trip, {
      title: 'Fuel',
      amount: 40,
      category: 'travel',
      paidById: maya.id,
      splitMode: 'equal',
      participantIds: [maya.id, noah.id],
      dayKey: '2026-12-03',
    }).trip;

    const before = computeTripBalances(trip);
    // Maya: paid 40, share 50 + 20 = 70 -> net -30
    // Leo: net -30
    // Noah: net -20
    // You: net +80
    assert.equal(before.myNet, 80);
    assert.equal(before.transfers.length, 3);
    assert.equal(
      roundMoney(before.transfers.reduce((acc, t) => acc + t.amount, 0)),
      80,
    );

    // Record all simplified transfers -> everyone settles to 0
    for (const t of before.transfers) {
      const s = recordSettlement(trip, t.fromId, t.toId, t.amount, '2026-12-04', 'Settled');
      assert.equal(s.ok, true);
      trip = s.trip;
    }

    const after = computeTripBalances(trip);
    assert.equal(after.myNet, 0);
    assert.equal(after.transfers.length, 0);
    assert.ok(after.memberSummaries.every((m) => m.net === 0));

    // WhatsApp-ready share summary
    const summaryText = formatTripShareSummary(trip);
    assert.match(summaryText, /Weekend Roadtrip/);
    assert.match(summaryText, /All settled up!/);

    // Delete expense
    const expId = trip.expenses[0].id;
    trip = deleteExpenseFromTrip(trip, expId);
    assert.equal(trip.expenses.length, 1);
  });
});
