// Pure, offline-first JSON Backup & Restore engine for transferring FocusCat between phones.

import { deserializeState } from './storage';
import type { FocusCatState } from './types';

export const BACKUP_FORMAT = 'focuscat-backup';
export const BACKUP_VERSION = 1;

export interface FocusCatBackupPayload<TLife = unknown> {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  appVersion: string;
  state: FocusCatState;
  lifeState: TLife;
}

export interface BackupSummary {
  exportedAt: string;
  appVersion: string;
  userName: string;
  sessionsCount: number;
  unlockedCatsCount: number;
  fish: number;
  notesCount: number;
  todosCount: number;
  remindersCount: number;
  habitsCount: number;
  transactionsCount: number;
  savingsGoalsCount: number;
  debtsCount: number;
  tripsCount: number;
}

export type ParseBackupResult<TLife> =
  | {
      ok: true;
      state: FocusCatState;
      lifeState: TLife;
      summary: BackupSummary;
    }
  | {
      ok: false;
      error: string;
    };

export function buildBackupJson<TLife>(
  state: FocusCatState,
  lifeState: TLife,
  appVersion: string,
  nowIso = new Date().toISOString(),
): string {
  const payload: FocusCatBackupPayload<TLife> = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: nowIso,
    appVersion,
    state,
    lifeState,
  };
  return JSON.stringify(payload);
}

/**
 * Safely parses & validates a FocusCat backup JSON string pasted from another device.
 * Accepts a `deserializeLife` callback to avoid circular imports with LifeContext.
 */
export function parseBackupJson<TLife extends {
  notes: unknown[];
  todos: unknown[];
  reminders: unknown[];
  habits?: unknown[];
  trips: unknown[];
  finance?: {
    transactions?: unknown[];
    savingsGoals?: unknown[];
    debts?: unknown[];
  };
}>(
  rawInput: string,
  deserializeLife: (raw: string) => TLife,
): ParseBackupResult<TLife> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please paste your backup data first.' };
  }

  let parsed: Partial<FocusCatBackupPayload> | null = null;
  try {
    parsed = JSON.parse(trimmed) as Partial<FocusCatBackupPayload>;
  } catch {
    return {
      ok: false,
      error: 'Could not read backup text. Make sure you copied the entire backup message.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup format is invalid.' };
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return {
      ok: false,
      error: 'This text is not a FocusCat backup.',
    };
  }

  if (!parsed.state || typeof parsed.state !== 'object') {
    return {
      ok: false,
      error: 'Backup is missing FocusCat core progress.',
    };
  }

  const state = deserializeState(JSON.stringify(parsed.state));
  const lifeState = deserializeLife(
    parsed.lifeState && typeof parsed.lifeState === 'object'
      ? JSON.stringify(parsed.lifeState)
      : '',
  );

  const unlockedCatsCount = Object.values(state.cats).filter(Boolean).length;

  return {
    ok: true,
    state,
    lifeState,
    summary: {
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : 'unknown',
      userName: state.userName,
      sessionsCount: state.sessions.length,
      unlockedCatsCount,
      fish: state.fish,
      notesCount: lifeState.notes.length,
      todosCount: lifeState.todos.length,
      remindersCount: lifeState.reminders.length,
      habitsCount: lifeState.habits?.length ?? 0,
      transactionsCount: lifeState.finance?.transactions?.length ?? 0,
      savingsGoalsCount: lifeState.finance?.savingsGoals?.length ?? 0,
      debtsCount: lifeState.finance?.debts?.length ?? 0,
      tripsCount: lifeState.trips.length,
    },
  };
}
