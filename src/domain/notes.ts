// Pure domain types and helpers for Notes (Google Keep-style), To-Do Tasks, and Reminders.

export function formatDayKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDayKey(dayKey: string): Date {
  const parts = dayKey.split('-').map(Number);
  const y = Number.isFinite(parts[0]) ? parts[0] : 1970;
  const m = Number.isFinite(parts[1]) ? parts[1] : 1;
  const d = Number.isFinite(parts[2]) ? parts[2] : 1;
  const date = new Date(y, m - 1, d);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function daysBetweenDayKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function shiftDayKey(dayKey: string, deltaDays: number): string {
  const date = parseDayKey(dayKey);
  date.setDate(date.getDate() + deltaDays);
  return formatDayKey(date);
}

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Notes (Google Keep-style)
// ---------------------------------------------------------------------------

export type NoteColor =
  | 'cream'
  | 'peach'
  | 'honey'
  | 'sage'
  | 'sky'
  | 'lavender'
  | 'blush';

export const NOTE_COLORS: readonly NoteColor[] = [
  'cream',
  'peach',
  'honey',
  'sage',
  'sky',
  'lavender',
  'blush',
];

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  checklist: NoteChecklistItem[];
  color: NoteColor;
  pinned: boolean;
  labels: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteInput {
  id?: string;
  title?: string;
  body?: string;
  checklist?: NoteChecklistItem[];
  color?: NoteColor;
  pinned?: boolean;
  labels?: string[];
}

export type UpdateNotePatch = Partial<
  Pick<NoteItem, 'title' | 'body' | 'checklist' | 'color' | 'pinned' | 'labels'>
>;

function normalizeLabels(labels: string[] | undefined): string[] {
  if (!Array.isArray(labels)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function createNote(
  input: CreateNoteInput = {},
  nowIso = new Date().toISOString(),
): NoteItem {
  return {
    id: input.id ?? makeId('note'),
    title: input.title ?? '',
    body: input.body ?? '',
    checklist: Array.isArray(input.checklist)
      ? input.checklist.map((item) => ({ ...item }))
      : [],
    color: input.color ?? 'cream',
    pinned: Boolean(input.pinned),
    labels: normalizeLabels(input.labels),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function updateNote(
  notes: NoteItem[],
  noteId: string,
  patch: UpdateNotePatch,
  nowIso = new Date().toISOString(),
): NoteItem[] {
  return notes.map((note) => {
    if (note.id !== noteId) return note;
    return {
      ...note,
      ...patch,
      checklist: patch.checklist
        ? patch.checklist.map((item) => ({ ...item }))
        : note.checklist,
      labels: patch.labels ? normalizeLabels(patch.labels) : note.labels,
      updatedAt: nowIso,
    };
  });
}

export function toggleNotePin(
  notes: NoteItem[],
  noteId: string,
  nowIso = new Date().toISOString(),
): NoteItem[] {
  return notes.map((note) =>
    note.id === noteId
      ? { ...note, pinned: !note.pinned, updatedAt: nowIso }
      : note,
  );
}

export function toggleNoteChecklistItem(
  notes: NoteItem[],
  noteId: string,
  itemId: string,
  nowIso = new Date().toISOString(),
): NoteItem[] {
  return notes.map((note) => {
    if (note.id !== noteId) return note;
    let changed = false;
    const checklist = note.checklist.map((item) => {
      if (item.id !== itemId) return item;
      changed = true;
      return { ...item, done: !item.done };
    });
    if (!changed) return note;
    return { ...note, checklist, updatedAt: nowIso };
  });
}

export function duplicateNote(
  notes: NoteItem[],
  noteId: string,
  nowIso = new Date().toISOString(),
): NoteItem[] {
  const source = notes.find((n) => n.id === noteId);
  if (!source) return notes;
  const copy: NoteItem = {
    id: makeId('note'),
    title: source.title ? `${source.title} (copy)` : '',
    body: source.body,
    checklist: source.checklist.map((item) => ({
      id: makeId('chk'),
      text: item.text,
      done: item.done,
    })),
    color: source.color,
    pinned: false,
    labels: [...source.labels],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return [copy, ...notes];
}

export function deleteNote(notes: NoteItem[], noteId: string): NoteItem[] {
  return notes.filter((n) => n.id !== noteId);
}

export function filterAndSortNotes(
  notes: NoteItem[],
  query = '',
  labelFilter?: string | null,
): NoteItem[] {
  const q = query.trim().toLowerCase();
  const lf = labelFilter && labelFilter !== 'all' ? labelFilter.trim().toLowerCase() : '';

  return notes
    .filter((note) => {
      if (lf && !note.labels.some((label) => label.toLowerCase() === lf)) {
        return false;
      }
      if (!q) return true;
      if (note.title.toLowerCase().includes(q)) return true;
      if (note.body.toLowerCase().includes(q)) return true;
      if (note.checklist.some((item) => item.text.toLowerCase().includes(q))) {
        return true;
      }
      if (note.labels.some((label) => label.toLowerCase().includes(q))) {
        return true;
      }
      return false;
    })
    .slice()
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.updatedAt !== b.updatedAt) {
        return a.updatedAt > b.updatedAt ? -1 : 1;
      }
      return a.createdAt > b.createdAt ? -1 : a.createdAt < b.createdAt ? 1 : 0;
    });
}

// ---------------------------------------------------------------------------
// To-Do Tasks
// ---------------------------------------------------------------------------

export type TodoPriority = 'low' | 'medium' | 'high';

export type TodoCategory = 'personal' | 'work' | 'study' | 'errands' | 'other';

export interface TodoItem {
  id: string;
  title: string;
  note?: string;
  done: boolean;
  priority: TodoPriority;
  category: TodoCategory;
  dueDayKey?: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export type TodoFilter = 'all' | 'active' | 'done';

export interface CreateTodoInput {
  id?: string;
  title: string;
  note?: string;
  priority?: TodoPriority;
  category?: TodoCategory;
  dueDayKey?: string | null;
}

export type UpdateTodoPatch = Partial<
  Pick<TodoItem, 'title' | 'note' | 'priority' | 'category' | 'dueDayKey' | 'done'>
>;

const PRIORITY_RANK: Record<TodoPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function createTodo(
  input: CreateTodoInput,
  nowIso = new Date().toISOString(),
): TodoItem {
  const trimmedNote = input.note?.trim();
  return {
    id: input.id ?? makeId('todo'),
    title: input.title.trim(),
    ...(trimmedNote ? { note: trimmedNote } : {}),
    done: false,
    priority: input.priority ?? 'medium',
    category: input.category ?? 'personal',
    dueDayKey: input.dueDayKey ?? null,
    createdAt: nowIso,
    completedAt: null,
  };
}

export function toggleTodo(
  todos: TodoItem[],
  todoId: string,
  nowIso = new Date().toISOString(),
): TodoItem[] {
  return todos.map((todo) => {
    if (todo.id !== todoId) return todo;
    const nextDone = !todo.done;
    return {
      ...todo,
      done: nextDone,
      completedAt: nextDone ? nowIso : null,
    };
  });
}

export function updateTodo(
  todos: TodoItem[],
  todoId: string,
  patch: UpdateTodoPatch,
  nowIso = new Date().toISOString(),
): TodoItem[] {
  return todos.map((todo) => {
    if (todo.id !== todoId) return todo;
    const nextDone = patch.done ?? todo.done;
    return {
      ...todo,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : todo.title,
      done: nextDone,
      completedAt:
        patch.done !== undefined
          ? nextDone
            ? todo.completedAt ?? nowIso
            : null
          : todo.completedAt,
    };
  });
}

export function deleteTodo(todos: TodoItem[], todoId: string): TodoItem[] {
  return todos.filter((todo) => todo.id !== todoId);
}

export function clearCompletedTodos(todos: TodoItem[]): TodoItem[] {
  return todos.filter((todo) => !todo.done);
}

export function filterAndSortTodos(
  todos: TodoItem[],
  filter: TodoFilter = 'all',
): TodoItem[] {
  return todos
    .filter((todo) => {
      if (filter === 'active') return !todo.done;
      if (filter === 'done') return todo.done;
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pDiff !== 0) return pDiff;

      const aDue = a.dueDayKey ?? null;
      const bDue = b.dueDayKey ?? null;
      if (aDue && bDue && aDue !== bDue) return aDue < bDue ? -1 : 1;
      if (aDue && !bDue) return -1;
      if (!aDue && bDue) return 1;

      if (a.createdAt !== b.createdAt) {
        return a.createdAt > b.createdAt ? -1 : 1;
      }
      return 0;
    });
}

// ---------------------------------------------------------------------------
// Reminders (Birthdays, Anniversaries & Custom Events)
// ---------------------------------------------------------------------------

export type ReminderType = 'birthday' | 'anniversary' | 'event';

export interface ReminderItem {
  id: string;
  title: string;
  type: ReminderType;
  dateKey: string; // YYYY-MM-DD
  recurringYearly: boolean;
  note?: string;
  createdAt: string;
}

export interface ReminderOccurrence {
  nextDateKey: string;
  daysUntil: number;
  ageOrYears: number | null;
  isToday: boolean;
  label: string;
}

export interface CreateReminderInput {
  id?: string;
  title: string;
  type: ReminderType;
  dateKey: string;
  recurringYearly?: boolean;
  note?: string;
}

export type UpdateReminderPatch = Partial<
  Pick<ReminderItem, 'title' | 'type' | 'dateKey' | 'recurringYearly' | 'note'>
>;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function buildDayKey(year: number, month: number, day: number): string {
  const safeDay = month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(
    safeDay,
  ).padStart(2, '0')}`;
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function createReminder(
  input: CreateReminderInput,
  nowIso = new Date().toISOString(),
): ReminderItem {
  const trimmedNote = input.note?.trim();
  const defaultRecurring = input.type === 'birthday' || input.type === 'anniversary';
  return {
    id: input.id ?? makeId('rem'),
    title: input.title.trim(),
    type: input.type,
    dateKey: input.dateKey,
    recurringYearly: input.recurringYearly ?? defaultRecurring,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    createdAt: nowIso,
  };
}

export function updateReminder(
  reminders: ReminderItem[],
  reminderId: string,
  patch: UpdateReminderPatch,
): ReminderItem[] {
  return reminders.map((rem) => {
    if (rem.id !== reminderId) return rem;
    return {
      ...rem,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : rem.title,
    };
  });
}

export function deleteReminder(
  reminders: ReminderItem[],
  reminderId: string,
): ReminderItem[] {
  return reminders.filter((rem) => rem.id !== reminderId);
}

export function getNextOccurrence(
  reminder: ReminderItem,
  todayDayKey: string,
): ReminderOccurrence {
  const [origY, origM, origD] = reminder.dateKey.split('-').map(Number);
  const [todayY] = todayDayKey.split('-').map(Number);

  let nextDateKey: string;
  let nextYear: number;

  if (reminder.recurringYearly) {
    const thisYearCandidate = buildDayKey(todayY, origM, origD);
    if (daysBetweenDayKeys(todayDayKey, thisYearCandidate) >= 0) {
      nextDateKey = thisYearCandidate;
      nextYear = todayY;
    } else {
      nextYear = todayY + 1;
      nextDateKey = buildDayKey(nextYear, origM, origD);
    }
  } else {
    nextDateKey = reminder.dateKey;
    nextYear = origY;
  }

  const daysUntil = daysBetweenDayKeys(todayDayKey, nextDateKey);
  const isToday = daysUntil === 0;
  const ageOrYears =
    reminder.recurringYearly && Number.isFinite(origY) && origY < nextYear
      ? nextYear - origY
      : null;

  let label: string;
  if (reminder.type === 'birthday' && ageOrYears !== null) {
    if (daysUntil === 0) label = `Turns ${ageOrYears} today`;
    else if (daysUntil === 1) label = `Turns ${ageOrYears} tomorrow`;
    else label = `Turns ${ageOrYears} in ${daysUntil} days`;
  } else if (reminder.type === 'anniversary' && ageOrYears !== null) {
    const ord = ordinal(ageOrYears);
    if (daysUntil === 0) label = `${ord} anniversary today`;
    else if (daysUntil === 1) label = `${ord} anniversary tomorrow`;
    else label = `${ord} anniversary in ${daysUntil} days`;
  } else {
    if (daysUntil === 0) label = 'Today';
    else if (daysUntil === 1) label = 'Tomorrow';
    else if (daysUntil > 1) label = `In ${daysUntil} days`;
    else if (daysUntil === -1) label = 'Yesterday';
    else label = `${Math.abs(daysUntil)} days ago`;
  }

  return {
    nextDateKey,
    daysUntil,
    ageOrYears,
    isToday,
    label,
  };
}

export function sortUpcomingReminders(
  reminders: ReminderItem[],
  todayDayKey: string,
): ReminderItem[] {
  return reminders
    .map((reminder) => ({
      reminder,
      occurrence: getNextOccurrence(reminder, todayDayKey),
    }))
    .sort((a, b) => {
      const aPast = a.occurrence.daysUntil < 0;
      const bPast = b.occurrence.daysUntil < 0;
      if (aPast !== bPast) return aPast ? 1 : -1;
      if (!aPast) {
        if (a.occurrence.daysUntil !== b.occurrence.daysUntil) {
          return a.occurrence.daysUntil - b.occurrence.daysUntil;
        }
      } else {
        // Past one-time events: most recent first
        if (a.occurrence.daysUntil !== b.occurrence.daysUntil) {
          return b.occurrence.daysUntil - a.occurrence.daysUntil;
        }
      }
      return a.reminder.title.localeCompare(b.reminder.title);
    })
    .map((entry) => entry.reminder);
}
