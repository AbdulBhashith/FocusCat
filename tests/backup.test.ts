import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BACKUP_FORMAT, buildBackupJson, parseBackupJson } from '../src/domain/backup';
import { createInitialState } from '../src/domain/economy';
import { createEmptyFinanceState, addFinanceTransaction, addSavingsGoal } from '../src/domain/finance';
import { createNote } from '../src/domain/notes';

function makeDummyLifeDeserializer() {
  return (raw: string) => {
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      finance: parsed.finance ?? createEmptyFinanceState('₹'),
    };
  };
}

describe('offline phone-to-phone backup', () => {
  it('round-trips complete FocusCat & Life data with accurate summary counts', () => {
    const state = {
      ...createInitialState('2027-01-02T10:00:00.000Z'),
      userName: 'Abdul',
      avatarId: 'yuzu' as const,
      fish: 245,
      themeId: 'glass' as const,
      appearance: 'night' as const,
    };
    let finance = createEmptyFinanceState('₹');
    finance = addFinanceTransaction(finance, {
      type: 'income',
      amount: 10000,
      categoryId: 'salary',
      account: 'bank',
      title: 'Monthly Salary',
      dayKey: '2027-01-01',
    }).state;
    finance = addSavingsGoal(finance, {
      name: 'Emergency Fund',
      targetAmount: 50000,
      initialAmount: 2500,
      dayKey: '2027-01-01',
    }).state;

    const lifeState = {
      notes: [createNote({ title: 'Packing list', body: 'Chargers' })],
      todos: [{ id: 't1' }],
      reminders: [{ id: 'r1' }],
      habits: [{ id: 'h1' }],
      trips: [{ id: 'trip1' }],
      finance,
    };

    const json = buildBackupJson(state, lifeState, '1.14.0', '2027-01-02T12:00:00.000Z');
    const parsedRaw = JSON.parse(json);
    assert.equal(parsedRaw.format, BACKUP_FORMAT);

    const restored = parseBackupJson(json, makeDummyLifeDeserializer());
    assert.equal(restored.ok, true);
    if (!restored.ok) return;

    assert.equal(restored.state.userName, 'Abdul');
    assert.equal(restored.state.avatarId, 'yuzu');
    assert.equal(restored.state.fish, 245);
    assert.equal(restored.state.themeId, 'glass');
    assert.equal(restored.state.appearance, 'night');
    assert.equal(restored.summary.appVersion, '1.14.0');
    assert.equal(restored.summary.notesCount, 1);
    assert.equal(restored.summary.todosCount, 1);
    assert.equal(restored.summary.remindersCount, 1);
    assert.equal(restored.summary.habitsCount, 1);
    assert.equal(restored.summary.transactionsCount, 1);
    assert.equal(restored.summary.savingsGoalsCount, 1);
    assert.equal(restored.summary.tripsCount, 1);
  });

  it('rejects empty, corrupt, or non-FocusCat backup text cleanly', () => {
    const deserialize = makeDummyLifeDeserializer();
    assert.equal(parseBackupJson('   ', deserialize).ok, false);
    assert.equal(parseBackupJson('{bad json', deserialize).ok, false);
    assert.equal(parseBackupJson('{"format":"other","state":{}}', deserialize).ok, false);
    assert.equal(parseBackupJson('{"format":"focuscat-backup"}', deserialize).ok, false);
  });
});
