import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BellRing,
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  LayoutGrid,
  List,
  ListChecks,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  Repeat,
  Search,
  StickyNote,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import {
  filterAndSortNotes,
  filterAndSortTodos,
  getNextOccurrence,
  NOTE_COLORS,
  shiftDayKey,
  sortUpcomingReminders,
  type NoteChecklistItem,
  type NoteColor,
  type NoteItem,
  type ReminderItem,
  type ReminderType,
  type TodoCategory,
  type TodoFilter,
  type TodoItem,
  type TodoPriority,
} from '@/domain/notes';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import type { ThemePalette } from '@/theme/themes';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type SubTab = 'notes' | 'todos' | 'reminders';

const PRIORITIES: readonly TodoPriority[] = ['low', 'medium', 'high'];
const PRIORITY_LABELS: Record<TodoPriority, string> = {
  low: 'Low',
  medium: 'Med',
  high: 'High',
};

const CATEGORIES: readonly TodoCategory[] = ['personal', 'work', 'study', 'errands', 'other'];
const CATEGORY_LABELS: Record<TodoCategory, string> = {
  personal: 'Personal',
  work: 'Work',
  study: 'Study',
  errands: 'Errands',
  other: 'Other',
};

const REMINDER_TYPES: readonly ReminderType[] = ['birthday', 'anniversary', 'event'];
const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  event: 'Event',
};

const MONTH_NAMES = [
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

function isValidDayKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function formatPrettyDate(dayKey: string, includeYear = true): string {
  if (!isValidDayKey(dayKey)) return dayKey;
  const [y, m, d] = dayKey.split('-').map(Number);
  const month = MONTH_NAMES[(m ?? 1) - 1] ?? '';
  return includeYear ? `${month} ${d}, ${y}` : `${month} ${d}`;
}

function formatDueBadge(dueDayKey: string, todayDayKey: string): { text: string; overdue: boolean } {
  if (dueDayKey === todayDayKey) return { text: 'Today', overdue: false };
  if (dueDayKey === shiftDayKey(todayDayKey, 1)) return { text: 'Tomorrow', overdue: false };
  if (dueDayKey < todayDayKey) {
    return { text: `Overdue • ${formatPrettyDate(dueDayKey, false)}`, overdue: true };
  }
  return { text: formatPrettyDate(dueDayKey, false), overdue: false };
}

function getNextMonthDayKey(todayDayKey: string): string {
  const [y, m, d] = todayDayKey.split('-').map(Number);
  const nextMonthIndex = (m ?? 1) % 12;
  const nextYear = (m ?? 1) === 12 ? (y ?? 2027) + 1 : (y ?? 2027);
  const lastDay = new Date(nextYear, nextMonthIndex + 1, 0).getDate();
  const safeDay = Math.min(d ?? 1, lastDay);
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonthIndex + 1).padStart(
    2,
    '0',
  )}-${String(safeDay).padStart(2, '0')}`;
}

function makeTempChecklistId(): string {
  return `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeTabParam(raw?: string | string[]): SubTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'todos' || value === 'todo') return 'todos';
  if (value === 'reminders' || value === 'reminder') return 'reminders';
  return 'notes';
}

interface NoteColorStyle {
  bg: string;
  border: string;
  lip: string;
  swatch: string;
  chipBg: string;
}

function getNoteColorStyle(color: NoteColor, palette: ThemePalette, isNight: boolean): NoteColorStyle {
  if (!isNight) {
    switch (color) {
      case 'peach':
        return {
          bg: palette.peachSoft,
          border: '#F5CDBB',
          lip: '#E6B29C',
          swatch: '#FFB393',
          chipBg: 'rgba(255,255,255,0.68)',
        };
      case 'honey':
        return {
          bg: palette.honeySoft,
          border: '#F0D994',
          lip: '#DFC372',
          swatch: '#F8D472',
          chipBg: 'rgba(255,255,255,0.7)',
        };
      case 'sage':
        return {
          bg: palette.sageSoft,
          border: '#C5E4CC',
          lip: '#A9D1B3',
          swatch: '#96D1A6',
          chipBg: 'rgba(255,255,255,0.7)',
        };
      case 'sky':
        return {
          bg: palette.skySoft,
          border: '#C2DDF2',
          lip: '#A4C8E3',
          swatch: '#91C4EB',
          chipBg: 'rgba(255,255,255,0.7)',
        };
      case 'lavender':
        return {
          bg: palette.lavenderSoft,
          border: '#D8CEF0',
          lip: '#C2B4E0',
          swatch: '#C5B2EA',
          chipBg: 'rgba(255,255,255,0.7)',
        };
      case 'blush':
        return {
          bg: palette.blushSoft,
          border: '#F2CCD4',
          lip: '#E0B0BB',
          swatch: '#F5B0BE',
          chipBg: 'rgba(255,255,255,0.7)',
        };
      case 'cream':
      default:
        return {
          bg: palette.creamCard,
          border: palette.border,
          lip: palette.lipNeutral,
          swatch: palette.creamDeep,
          chipBg: palette.creamMuted,
        };
    }
  }

  switch (color) {
    case 'peach':
      return {
        bg: palette.peachSoft,
        border: '#6A4434',
        lip: '#271913',
        swatch: '#FF9D72',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'honey':
      return {
        bg: palette.honeySoft,
        border: '#665229',
        lip: '#241C0E',
        swatch: '#F7CE63',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'sage':
      return {
        bg: palette.sageSoft,
        border: '#355940',
        lip: '#142118',
        swatch: '#78C48F',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'sky':
      return {
        bg: palette.skySoft,
        border: '#334F69',
        lip: '#121E28',
        swatch: '#7AB8EA',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'lavender':
      return {
        bg: palette.lavenderSoft,
        border: '#4E3F6B',
        lip: '#1C1626',
        swatch: '#BFA9E8',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'blush':
      return {
        bg: palette.blushSoft,
        border: '#663844',
        lip: '#241418',
        swatch: '#F39EAE',
        chipBg: 'rgba(0,0,0,0.24)',
      };
    case 'cream':
    default:
      return {
        bg: palette.creamCard,
        border: palette.borderStrong,
        lip: palette.lipNeutral,
        swatch: '#5E514A',
        chipBg: 'rgba(255,255,255,0.08)',
      };
  }
}

export default function NotesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors, isNight } = useTheme();
  const { setTaskName } = useFocusCat();
  const {
    todayDayKey,
    notes,
    addNote,
    updateNote,
    toggleNotePin,
    toggleNoteChecklistItem,
    duplicateNote,
    deleteNote,
    todos,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
    clearCompletedTodos,
    reminders,
    addReminder,
    updateReminder,
    deleteReminder,
  } = useLife();

  const [activeTab, setActiveTab] = useState<SubTab>(() => normalizeTabParam(params.tab));

  useEffect(() => {
    if (params.tab) {
      setActiveTab(normalizeTabParam(params.tab));
    }
  }, [params.tab]);

  // --- Notes state ---
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLabel, setSelectedLabel] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Note editor modal state
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteColor, setNoteColor] = useState<NoteColor>('cream');
  const [notePinned, setNotePinned] = useState(false);
  const [noteChecklist, setNoteChecklist] = useState<NoteChecklistItem[]>([]);
  const [noteChecklistMode, setNoteChecklistMode] = useState(false);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [noteLabels, setNoteLabels] = useState<string[]>([]);
  const [newLabelInput, setNewLabelInput] = useState('');

  // --- To-Do state ---
  const [quickTodoTitle, setQuickTodoTitle] = useState('');
  const [quickTodoPriority, setQuickTodoPriority] = useState<TodoPriority>('medium');
  const [todoFilter, setTodoFilter] = useState<TodoFilter>('all');

  // Todo editor modal state
  const [todoModalVisible, setTodoModalVisible] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoNote, setTodoNote] = useState('');
  const [todoPriority, setTodoPriority] = useState<TodoPriority>('medium');
  const [todoCategory, setTodoCategory] = useState<TodoCategory>('personal');
  const [todoDueInput, setTodoDueInput] = useState('');
  const [todoError, setTodoError] = useState<string | null>(null);

  // --- Reminder state ---
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [remType, setRemType] = useState<ReminderType>('birthday');
  const [remTitle, setRemTitle] = useState('');
  const [remDateInput, setRemDateInput] = useState(todayDayKey);
  const [remRecurring, setRemRecurring] = useState(true);
  const [remNote, setRemNote] = useState('');
  const [remError, setRemError] = useState<string | null>(null);

  // --- Derived summaries ---
  const activeTodoCount = useMemo(() => todos.filter((t) => !t.done).length, [todos]);
  const completedTodoCount = useMemo(() => todos.filter((t) => t.done).length, [todos]);

  const sortedReminders = useMemo(
    () => sortUpcomingReminders(reminders, todayDayKey),
    [reminders, todayDayKey],
  );

  const upcomingReminders = useMemo(
    () =>
      sortedReminders
        .map((item) => ({ item, occ: getNextOccurrence(item, todayDayKey) }))
        .filter((entry) => entry.occ.daysUntil >= 0),
    [sortedReminders, todayDayKey],
  );

  const pastReminders = useMemo(
    () =>
      sortedReminders
        .map((item) => ({ item, occ: getNextOccurrence(item, todayDayKey) }))
        .filter((entry) => entry.occ.daysUntil < 0),
    [sortedReminders, todayDayKey],
  );

  const allUniqueLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const note of notes) {
      for (const lbl of note.labels) {
        const key = lbl.trim().toLowerCase();
        if (key && !map.has(key)) {
          map.set(key, lbl.trim());
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  useEffect(() => {
    if (
      selectedLabel !== 'all' &&
      !allUniqueLabels.some((l) => l.toLowerCase() === selectedLabel.toLowerCase())
    ) {
      setSelectedLabel('all');
    }
  }, [allUniqueLabels, selectedLabel]);

  const filteredNotes = useMemo(
    () => filterAndSortNotes(notes, searchQuery, selectedLabel),
    [notes, searchQuery, selectedLabel],
  );

  const pinnedNotes = useMemo(() => filteredNotes.filter((n) => n.pinned), [filteredNotes]);
  const otherNotes = useMemo(() => filteredNotes.filter((n) => !n.pinned), [filteredNotes]);

  const filteredTodos = useMemo(
    () => filterAndSortTodos(todos, todoFilter),
    [todos, todoFilter],
  );

  // --- Priority / Reminder color helpers ---
  const getPriorityBadgeColors = (priority: TodoPriority) => {
    if (priority === 'high') {
      return {
        bg: colors.dangerSoft,
        text: isNight ? colors.danger : colors.dangerDark,
        dot: colors.danger,
      };
    }
    if (priority === 'medium') {
      return {
        bg: colors.honeySoft,
        text: isNight ? colors.honey : colors.honeyDark,
        dot: colors.honey,
      };
    }
    return {
      bg: colors.sageSoft,
      text: isNight ? colors.sage : colors.sageDark,
      dot: colors.sage,
    };
  };

  const getReminderTypeStyle = (type: ReminderType) => {
    if (type === 'birthday') {
      return {
        bg: colors.blushSoft,
        border: colors.blush,
        lip: colors.blushDark,
        fg: isNight ? colors.blush : colors.blushDark,
        Icon: Cake,
      };
    }
    if (type === 'anniversary') {
      return {
        bg: colors.lavenderSoft,
        border: colors.lavender,
        lip: colors.lavenderDark,
        fg: isNight ? colors.lavender : colors.lavenderDark,
        Icon: Heart,
      };
    }
    return {
      bg: colors.skySoft,
      border: colors.sky,
      lip: colors.skyDark,
      fg: isNight ? colors.sky : colors.skyDark,
      Icon: Calendar,
    };
  };

  // --- Note modal handlers ---
  const openNewNoteModal = () => {
    haptics.tap();
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteBody('');
    setNoteColor('cream');
    setNotePinned(false);
    setNoteChecklist([]);
    setNoteChecklistMode(false);
    setNewChecklistText('');
    setNoteLabels(selectedLabel !== 'all' ? [selectedLabel] : []);
    setNewLabelInput('');
    setNoteModalVisible(true);
  };

  const openEditNoteModal = (note: NoteItem) => {
    haptics.tap();
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteBody(note.body);
    setNoteColor(note.color);
    setNotePinned(note.pinned);
    setNoteChecklist(note.checklist.map((item) => ({ ...item })));
    setNoteChecklistMode(note.checklist.length > 0);
    setNewChecklistText('');
    setNoteLabels([...note.labels]);
    setNewLabelInput('');
    setNoteModalVisible(true);
  };

  const appendChecklistItem = () => {
    const trimmed = newChecklistText.trim();
    if (!trimmed) return;
    haptics.tap();
    setNoteChecklist((prev) => [...prev, { id: makeTempChecklistId(), text: trimmed, done: false }]);
    setNewChecklistText('');
    setNoteChecklistMode(true);
  };

  const parseAndAppendLabels = (raw: string, base: string[]): string[] => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const seen = new Set(base.map((l) => l.toLowerCase()));
    const next = [...base];
    for (const part of parts) {
      const key = part.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        next.push(part);
      }
    }
    return next;
  };

  const handleAddLabelFromInput = () => {
    if (!newLabelInput.trim()) return;
    haptics.select();
    setNoteLabels((prev) => parseAndAppendLabels(newLabelInput, prev));
    setNewLabelInput('');
  };

  const handleSaveNote = () => {
    const finalChecklist = newChecklistText.trim()
      ? [
          ...noteChecklist,
          { id: makeTempChecklistId(), text: newChecklistText.trim(), done: false },
        ]
      : noteChecklist;
    const cleanedChecklist = finalChecklist
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text.length > 0);
    const finalLabels = newLabelInput.trim()
      ? parseAndAppendLabels(newLabelInput, noteLabels)
      : noteLabels;
    const trimmedTitle = noteTitle.trim();
    const trimmedBody = noteBody.trim();

    if (!trimmedTitle && !trimmedBody && cleanedChecklist.length === 0) {
      setNoteModalVisible(false);
      return;
    }

    haptics.success();
    if (editingNoteId) {
      updateNote(editingNoteId, {
        title: trimmedTitle,
        body: trimmedBody,
        color: noteColor,
        pinned: notePinned,
        checklist: cleanedChecklist,
        labels: finalLabels,
      });
    } else {
      addNote({
        title: trimmedTitle,
        body: trimmedBody,
        color: noteColor,
        pinned: notePinned,
        checklist: cleanedChecklist,
        labels: finalLabels,
      });
    }
    setNoteModalVisible(false);
  };

  const handleDuplicateNote = () => {
    if (!editingNoteId) return;
    haptics.success();
    duplicateNote(editingNoteId);
    setNoteModalVisible(false);
  };

  const handleDeleteNote = (noteId: string) => {
    haptics.warning();
    Alert.alert('Delete note?', 'This note will be permanently removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteNote(noteId);
          setNoteModalVisible(false);
        },
      },
    ]);
  };

  // --- Todo handlers ---
  const cycleQuickPriority = () => {
    haptics.select();
    const idx = PRIORITIES.indexOf(quickTodoPriority);
    setQuickTodoPriority(PRIORITIES[(idx + 1) % PRIORITIES.length]);
  };

  const handleQuickAddTodo = () => {
    const trimmed = quickTodoTitle.trim();
    if (!trimmed) return;
    haptics.success();
    addTodo({
      title: trimmed,
      priority: quickTodoPriority,
      category: 'personal',
    });
    setQuickTodoTitle('');
  };

  const openNewTodoModal = () => {
    haptics.tap();
    setEditingTodoId(null);
    setTodoTitle('');
    setTodoNote('');
    setTodoPriority('medium');
    setTodoCategory('personal');
    setTodoDueInput('');
    setTodoError(null);
    setTodoModalVisible(true);
  };

  const openEditTodoModal = (todo: TodoItem) => {
    haptics.tap();
    setEditingTodoId(todo.id);
    setTodoTitle(todo.title);
    setTodoNote(todo.note ?? '');
    setTodoPriority(todo.priority);
    setTodoCategory(todo.category);
    setTodoDueInput(todo.dueDayKey ?? '');
    setTodoError(null);
    setTodoModalVisible(true);
  };

  const handleSaveTodo = () => {
    const trimmedTitle = todoTitle.trim();
    if (!trimmedTitle) {
      setTodoError('Please enter a task title.');
      return;
    }
    const trimmedDue = todoDueInput.trim();
    if (trimmedDue && !isValidDayKey(trimmedDue)) {
      setTodoError('Use YYYY-MM-DD for the due date (or leave blank).');
      return;
    }

    haptics.success();
    if (editingTodoId) {
      updateTodo(editingTodoId, {
        title: trimmedTitle,
        note: todoNote.trim() || undefined,
        priority: todoPriority,
        category: todoCategory,
        dueDayKey: trimmedDue || null,
      });
    } else {
      addTodo({
        title: trimmedTitle,
        note: todoNote.trim() || undefined,
        priority: todoPriority,
        category: todoCategory,
        dueDayKey: trimmedDue || null,
      });
    }
    setTodoModalVisible(false);
  };

  const handleDeleteTodo = (todoId: string) => {
    haptics.warning();
    deleteTodo(todoId);
    if (editingTodoId === todoId) setTodoModalVisible(false);
  };

  const handleFocusTodo = (todo: TodoItem) => {
    haptics.press();
    setTaskName(todo.title);
    router.push('/(tabs)');
  };

  // --- Reminder handlers ---
  const openNewReminderModal = () => {
    haptics.tap();
    setEditingReminderId(null);
    setRemType('birthday');
    setRemTitle('');
    setRemDateInput(todayDayKey);
    setRemRecurring(true);
    setRemNote('');
    setRemError(null);
    setReminderModalVisible(true);
  };

  const openEditReminderModal = (rem: ReminderItem) => {
    haptics.tap();
    setEditingReminderId(rem.id);
    setRemType(rem.type);
    setRemTitle(rem.title);
    setRemDateInput(rem.dateKey);
    setRemRecurring(rem.recurringYearly);
    setRemNote(rem.note ?? '');
    setRemError(null);
    setReminderModalVisible(true);
  };

  const handleSelectReminderType = (nextType: ReminderType) => {
    haptics.select();
    setRemType(nextType);
    if (!editingReminderId) {
      setRemRecurring(nextType === 'birthday' || nextType === 'anniversary');
    }
  };

  const handleSaveReminder = () => {
    const trimmedTitle = remTitle.trim();
    const trimmedDate = remDateInput.trim();
    if (!trimmedTitle) {
      setRemError('Please give this reminder a title.');
      return;
    }
    if (!isValidDayKey(trimmedDate)) {
      setRemError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }

    haptics.success();
    if (editingReminderId) {
      updateReminder(editingReminderId, {
        title: trimmedTitle,
        type: remType,
        dateKey: trimmedDate,
        recurringYearly: remRecurring,
        note: remNote.trim() || undefined,
      });
    } else {
      addReminder({
        title: trimmedTitle,
        type: remType,
        dateKey: trimmedDate,
        recurringYearly: remRecurring,
        note: remNote.trim() || undefined,
      });
    }
    setReminderModalVisible(false);
  };

  const handleDeleteReminder = (reminderId: string) => {
    haptics.warning();
    Alert.alert('Delete reminder?', 'This reminder will be removed from your list.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteReminder(reminderId);
          setReminderModalVisible(false);
        },
      },
    ]);
  };

  // --- Header + action ---
  const handleHeaderAdd = () => {
    if (activeTab === 'notes') openNewNoteModal();
    else if (activeTab === 'todos') openNewTodoModal();
    else openNewReminderModal();
  };

  // --- Render helpers ---
  const renderNoteCard = (note: NoteItem) => {
    const tone = getNoteColorStyle(note.color, colors, isNight);
    const maxItems = viewMode === 'grid' ? 6 : 8;
    const shownChecklist = note.checklist.slice(0, maxItems);
    const hiddenChecklistCount = Math.max(0, note.checklist.length - shownChecklist.length);
    const doneCount = note.checklist.filter((c) => c.done).length;
    const maxLabels = viewMode === 'grid' ? 2 : 5;
    const shownLabels = note.labels.slice(0, maxLabels);
    const hiddenLabelCount = Math.max(0, note.labels.length - shownLabels.length);

    return (
      <Pressable
        key={note.id}
        onPress={() => openEditNoteModal(note)}
        style={styles.noteCardPressable}
        accessibilityRole="button"
        accessibilityLabel={note.title || 'Untitled note'}
      >
        <SoftCard
          tint={tone.bg}
          borderColor={tone.border}
          lipColor={tone.lip}
          lipHeight={4}
          radius={radii.lg}
          contentStyle={styles.noteCardInner}
        >
          {/* Top row: title + pin toggle */}
          <View style={styles.noteCardTop}>
            <Text
              style={[
                styles.noteCardTitle,
                { color: note.title ? colors.ink : colors.inkMuted },
              ]}
              numberOfLines={2}
            >
              {note.title || (note.body || note.checklist.length > 0 ? '' : 'Empty note')}
            </Text>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                haptics.select();
                toggleNotePin(note.id);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={note.pinned ? 'Unpin note' : 'Pin note'}
              style={[
                styles.pinBadge,
                {
                  backgroundColor: note.pinned ? colors.peachSoft : tone.chipBg,
                },
              ]}
            >
              <Pin
                size={12}
                color={
                  note.pinned
                    ? isNight
                      ? colors.peach
                      : colors.peachDark
                    : colors.inkMuted
                }
                strokeWidth={2.5}
              />
            </Pressable>
          </View>

          {/* Body preview */}
          {note.body ? (
            <Text
              style={[styles.noteCardBody, { color: colors.inkSoft }]}
              numberOfLines={viewMode === 'grid' ? 6 : 4}
            >
              {note.body}
            </Text>
          ) : null}

          {/* Interactive checklist items */}
          {shownChecklist.length > 0 ? (
            <View style={styles.noteChecklistWrap}>
              {shownChecklist.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={(e) => {
                    e.stopPropagation();
                    haptics.select();
                    toggleNoteChecklistItem(note.id, item.id);
                  }}
                  hitSlop={4}
                  style={styles.noteChecklistRow}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.done }}
                >
                  <View
                    style={[
                      styles.noteCheckBox,
                      item.done
                        ? { backgroundColor: colors.sage, borderColor: colors.sageDark }
                        : { backgroundColor: 'transparent', borderColor: colors.inkMuted },
                    ]}
                  >
                    {item.done ? <Check size={10} color="#FFFFFF" strokeWidth={3.2} /> : null}
                  </View>
                  <Text
                    style={[
                      styles.noteCheckText,
                      {
                        color: item.done ? colors.inkMuted : colors.ink,
                        textDecorationLine: item.done ? 'line-through' : 'none',
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {item.text}
                  </Text>
                </Pressable>
              ))}
              {hiddenChecklistCount > 0 ? (
                <Text style={[styles.moreHint, { color: colors.inkMuted }]}>
                  +{hiddenChecklistCount} more {hiddenChecklistCount === 1 ? 'item' : 'items'}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Labels & checklist summary */}
          {shownLabels.length > 0 || note.checklist.length > 0 ? (
            <View style={styles.noteFooter}>
              <View style={styles.labelChipRow}>
                {shownLabels.map((lbl) => (
                  <View
                    key={lbl}
                    style={[styles.noteLabelChip, { backgroundColor: tone.chipBg }]}
                  >
                    <Text
                      style={[styles.noteLabelChipText, { color: colors.inkSoft }]}
                      numberOfLines={1}
                    >
                      {lbl}
                    </Text>
                  </View>
                ))}
                {hiddenLabelCount > 0 ? (
                  <View style={[styles.noteLabelChip, { backgroundColor: tone.chipBg }]}>
                    <Text style={[styles.noteLabelChipText, { color: colors.inkMuted }]}>
                      +{hiddenLabelCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              {note.checklist.length > 0 ? (
                <Text style={[styles.doneRatioText, { color: colors.inkMuted }]}>
                  {doneCount}/{note.checklist.length}
                </Text>
              ) : null}
            </View>
          ) : null}
        </SoftCard>
      </Pressable>
    );
  };

  const renderNotesCollection = (items: NoteItem[]) => {
    if (viewMode === 'list') {
      return <View style={styles.listStack}>{items.map(renderNoteCard)}</View>;
    }
    const leftCol: NoteItem[] = [];
    const rightCol: NoteItem[] = [];
    items.forEach((item, index) => {
      if (index % 2 === 0) leftCol.push(item);
      else rightCol.push(item);
    });
    return (
      <View style={styles.masonryRow}>
        <View style={styles.masonryCol}>{leftCol.map(renderNoteCard)}</View>
        <View style={styles.masonryCol}>{rightCol.map(renderNoteCard)}</View>
      </View>
    );
  };

  const renderReminderCard = (item: ReminderItem) => {
    const occ = getNextOccurrence(item, todayDayKey);
    const typeStyle = getReminderTypeStyle(item.type);
    const Icon = typeStyle.Icon;

    const countdownText =
      occ.daysUntil === 0
        ? 'Today!'
        : occ.daysUntil === 1
          ? 'Tomorrow'
          : occ.daysUntil > 1
            ? `In ${occ.daysUntil}d`
            : occ.daysUntil === -1
              ? 'Yesterday'
              : `${Math.abs(occ.daysUntil)}d ago`;

    const isSoon = occ.daysUntil >= 0 && occ.daysUntil <= 7;

    return (
      <Pressable
        key={item.id}
        onPress={() => openEditReminderModal(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${occ.label}`}
      >
        <SoftCard lipHeight={3} contentStyle={styles.reminderCard}>
          <View style={[styles.reminderIconWrap, { backgroundColor: typeStyle.bg }]}>
            <Icon size={21} color={typeStyle.fg} strokeWidth={2.3} />
          </View>

          <View style={styles.flex}>
            <Text style={[styles.reminderTitle, { color: colors.ink }]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.reminderMetaRow}>
              <Text style={[styles.reminderDateText, { color: colors.inkSoft }]}>
                {formatPrettyDate(occ.nextDateKey)}
              </Text>
              {occ.ageOrYears !== null ? (
                <View style={[styles.metaChip, { backgroundColor: typeStyle.bg }]}>
                  <Text style={[styles.metaChipText, { color: typeStyle.fg }]}>
                    {item.type === 'birthday'
                      ? `Turns ${occ.ageOrYears}`
                      : `${occ.ageOrYears} yrs`}
                  </Text>
                </View>
              ) : null}
              {item.recurringYearly ? (
                <View style={[styles.metaChip, { backgroundColor: colors.creamMuted }]}>
                  <Repeat size={9} color={colors.inkMuted} strokeWidth={2.6} />
                  <Text style={[styles.metaChipText, { color: colors.inkMuted }]}>Yearly</Text>
                </View>
              ) : null}
            </View>
            {item.note ? (
              <Text style={[styles.reminderNote, { color: colors.inkMuted }]} numberOfLines={1}>
                {item.note}
              </Text>
            ) : null}
          </View>

          <View style={styles.reminderRight}>
            <View
              style={[
                styles.countdownChip,
                {
                  backgroundColor:
                    occ.daysUntil === 0
                      ? colors.peach
                      : isSoon
                        ? typeStyle.bg
                        : colors.creamMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.countdownChipText,
                  {
                    color:
                      occ.daysUntil === 0
                        ? '#FFFFFF'
                        : isSoon
                          ? typeStyle.fg
                          : colors.inkSoft,
                  },
                ]}
              >
                {countdownText}
              </Text>
            </View>
            <View style={styles.reminderActionsRow}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  openEditReminderModal(item);
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Edit reminder"
              >
                <Pencil size={14} color={colors.inkMuted} strokeWidth={2.3} />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleDeleteReminder(item.id);
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Delete reminder"
              >
                <Trash2 size={14} color={colors.danger} strokeWidth={2.3} />
              </Pressable>
            </View>
          </View>
        </SoftCard>
      </Pressable>
    );
  };

  const quickPriorityTone = getPriorityBadgeColors(quickTodoPriority);
  const heroReminder = upcomingReminders[0] ?? null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <GlassBackdrop />
      {/* Sleek Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            haptics.tap();
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[
            styles.iconHeaderBtn,
            { backgroundColor: colors.creamCard, borderColor: colors.border },
          ]}
        >
          <ArrowLeft size={20} color={colors.ink} strokeWidth={2.5} />
        </Pressable>

        <View style={styles.headerCopy}>
          <Text style={[styles.headerTitle, { color: colors.ink }]}>Notes & Plan</Text>
          <Text style={[styles.headerSubtitle, { color: colors.inkMuted }]} numberOfLines={1}>
            {notes.length} {notes.length === 1 ? 'note' : 'notes'} • {activeTodoCount}{' '}
            {activeTodoCount === 1 ? 'todo' : 'todos'} • {upcomingReminders.length} upcoming
          </Text>
        </View>

        <Pressable
          onPress={handleHeaderAdd}
          accessibilityRole="button"
          accessibilityLabel={`Add new ${activeTab === 'notes' ? 'note' : activeTab === 'todos' ? 'to-do' : 'reminder'}`}
          style={[
            styles.addHeaderOuter,
            { backgroundColor: colors.peachDark },
          ]}
        >
          <View style={[styles.addHeaderInner, { backgroundColor: colors.peach }]}>
            <Plus size={20} color="#FFFFFF" strokeWidth={3} />
          </View>
        </Pressable>
      </View>

      {/* 3-way Segmented Pill Switcher */}
      <View style={styles.switcherWrap}>
        <View
          style={[
            styles.switcher,
            { backgroundColor: colors.creamMuted, borderColor: colors.border },
          ]}
        >
          {(
            [
              { id: 'notes', label: 'Notes', Icon: StickyNote, count: notes.length },
              { id: 'todos', label: 'To-Do', Icon: CheckCircle2, count: activeTodoCount },
              { id: 'reminders', label: 'Reminders', Icon: BellRing, count: upcomingReminders.length },
            ] as const
          ).map(({ id, label, Icon, count }) => {
            const active = activeTab === id;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  haptics.select();
                  setActiveTab(id);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.switcherBtn,
                  active && {
                    backgroundColor: colors.creamCard,
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                <Icon
                  size={15}
                  color={active ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted}
                  strokeWidth={2.4}
                />
                <Text
                  style={[
                    styles.switcherLabel,
                    { color: active ? colors.ink : colors.inkMuted },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
                {count > 0 ? (
                  <View
                    style={[
                      styles.tabBadge,
                      { backgroundColor: active ? colors.peachSoft : colors.creamDeep },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabBadgeText,
                        {
                          color: active
                            ? isNight
                              ? colors.peach
                              : colors.peachDark
                            : colors.inkMuted,
                        },
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ==================== NOTES SUB-TAB ==================== */}
        {activeTab === 'notes' ? (
          <>
            {/* Search & View Mode Row */}
            <View style={styles.searchRow}>
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Search size={17} color={colors.inkMuted} strokeWidth={2.4} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search notes, checklists, labels..."
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.searchInput, { color: colors.ink }]}
                  returnKeyType="search"
                />
                {searchQuery ? (
                  <Pressable
                    onPress={() => {
                      haptics.tap();
                      setSearchQuery('');
                    }}
                    hitSlop={8}
                    accessibilityLabel="Clear search"
                  >
                    <X size={16} color={colors.inkMuted} strokeWidth={2.5} />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={() => {
                  haptics.select();
                  setViewMode((m) => (m === 'grid' ? 'list' : 'grid'));
                }}
                accessibilityRole="button"
                accessibilityLabel={viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
                style={[
                  styles.viewToggleBtn,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                {viewMode === 'grid' ? (
                  <List size={19} color={colors.inkSoft} strokeWidth={2.4} />
                ) : (
                  <LayoutGrid size={19} color={colors.inkSoft} strokeWidth={2.4} />
                )}
              </Pressable>
            </View>

            {/* Dynamic Label Filter Chips */}
            {allUniqueLabels.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
              >
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setSelectedLabel('all');
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selectedLabel === 'all' ? colors.peach : colors.creamCard,
                      borderColor: selectedLabel === 'all' ? colors.peachDark : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: selectedLabel === 'all' ? '#FFFFFF' : colors.inkSoft },
                    ]}
                  >
                    All
                  </Text>
                </Pressable>
                {allUniqueLabels.map((lbl) => {
                  const selected = selectedLabel.toLowerCase() === lbl.toLowerCase();
                  return (
                    <Pressable
                      key={lbl}
                      onPress={() => {
                        haptics.select();
                        setSelectedLabel(selected ? 'all' : lbl);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: selected ? colors.peach : colors.creamCard,
                          borderColor: selected ? colors.peachDark : colors.border,
                        },
                      ]}
                    >
                      <Tag
                        size={11}
                        color={selected ? '#FFFFFF' : colors.inkMuted}
                        strokeWidth={2.5}
                      />
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: selected ? '#FFFFFF' : colors.inkSoft },
                        ]}
                      >
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {/* Notes List / Grid */}
            {filteredNotes.length === 0 ? (
              <SoftCard contentStyle={styles.emptyCard} lipHeight={4}>
                <View style={[styles.emptyIconCircle, { backgroundColor: colors.honeySoft }]}>
                  <StickyNote
                    size={28}
                    color={isNight ? colors.honey : colors.honeyDark}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                  {notes.length === 0 ? 'Your cozy notepad is empty' : 'No matching notes'}
                </Text>
                <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                  {notes.length === 0
                    ? 'Jot quick thoughts, make checklists, color-code ideas, and pin favorites to the top.'
                    : 'Try another keyword or clear your active label filter.'}
                </Text>
                {notes.length === 0 ? (
                  <TactileButton
                    label="New Note"
                    onPress={openNewNoteModal}
                    variant="peach"
                    size="sm"
                    icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.8} />}
                  />
                ) : (
                  <TactileButton
                    label="Clear Filters"
                    onPress={() => {
                      setSearchQuery('');
                      setSelectedLabel('all');
                    }}
                    variant="cream"
                    size="sm"
                  />
                )}
              </SoftCard>
            ) : (
              <View style={styles.notesSectionsWrap}>
                {pinnedNotes.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <View style={styles.sectionHeaderRow}>
                      <Pin size={12} color={colors.inkMuted} strokeWidth={2.6} />
                      <Text style={[styles.sectionEyebrow, { color: colors.inkMuted }]}>
                        PINNED
                      </Text>
                    </View>
                    {renderNotesCollection(pinnedNotes)}
                  </View>
                ) : null}

                {otherNotes.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    {pinnedNotes.length > 0 ? (
                      <Text style={[styles.sectionEyebrow, { color: colors.inkMuted }]}>
                        OTHERS
                      </Text>
                    ) : null}
                    {renderNotesCollection(otherNotes)}
                  </View>
                ) : null}
              </View>
            )}
          </>
        ) : null}

        {/* ==================== TO-DO SUB-TAB ==================== */}
        {activeTab === 'todos' ? (
          <>
            {/* Quick-Add Inline Bar */}
            <SoftCard lipHeight={4} contentStyle={styles.quickAddCard}>
              <Pressable
                onPress={cycleQuickPriority}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Priority ${PRIORITY_LABELS[quickTodoPriority]}, tap to cycle`}
                style={[
                  styles.priorityCycleBtn,
                  { backgroundColor: quickPriorityTone.bg },
                ]}
              >
                <View style={[styles.priorityDot, { backgroundColor: quickPriorityTone.dot }]} />
                <Text style={[styles.priorityCycleText, { color: quickPriorityTone.text }]}>
                  {PRIORITY_LABELS[quickTodoPriority]}
                </Text>
              </Pressable>

              <TextInput
                value={quickTodoTitle}
                onChangeText={setQuickTodoTitle}
                placeholder="Add a to-do..."
                placeholderTextColor={colors.inkMuted}
                style={[styles.quickAddInput, { color: colors.ink }]}
                returnKeyType="done"
                onSubmitEditing={handleQuickAddTodo}
              />

              <Pressable
                onPress={handleQuickAddTodo}
                disabled={!quickTodoTitle.trim()}
                accessibilityRole="button"
                accessibilityLabel="Add to-do"
                style={[
                  styles.quickAddBtn,
                  {
                    backgroundColor: quickTodoTitle.trim() ? colors.peach : colors.creamMuted,
                  },
                ]}
              >
                <Plus
                  size={18}
                  color={quickTodoTitle.trim() ? '#FFFFFF' : colors.inkMuted}
                  strokeWidth={3}
                />
              </Pressable>
            </SoftCard>

            {/* Filter Pills + Clear Done */}
            <View style={styles.todoFilterRow}>
              <View style={styles.todoFilterPills}>
                {(
                  [
                    { id: 'all', label: 'All', count: todos.length },
                    { id: 'active', label: 'Active', count: activeTodoCount },
                    { id: 'done', label: 'Done', count: completedTodoCount },
                  ] as const
                ).map((item) => {
                  const selected = todoFilter === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        haptics.select();
                        setTodoFilter(item.id);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: selected ? colors.peach : colors.creamCard,
                          borderColor: selected ? colors.peachDark : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: selected ? '#FFFFFF' : colors.inkSoft },
                        ]}
                      >
                        {item.label} ({item.count})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {completedTodoCount > 0 ? (
                <Pressable
                  onPress={() => {
                    haptics.warning();
                    clearCompletedTodos();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Clear completed to-dos"
                  style={[styles.clearDoneBtn, { backgroundColor: colors.dangerSoft }]}
                >
                  <Text
                    style={[
                      styles.clearDoneText,
                      { color: isNight ? colors.danger : colors.dangerDark },
                    ]}
                  >
                    Clear done
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Task Rows */}
            {filteredTodos.length === 0 ? (
              <SoftCard contentStyle={styles.emptyCard} lipHeight={4}>
                <View style={[styles.emptyIconCircle, { backgroundColor: colors.skySoft }]}>
                  <ListChecks
                    size={28}
                    color={isNight ? colors.sky : colors.skyDark}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                  {todos.length === 0
                    ? 'Nothing on your list yet'
                    : todoFilter === 'done'
                      ? 'No completed tasks yet'
                      : 'All caught up!'}
                </Text>
                <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                  {todos.length === 0
                    ? 'Add tasks above and tap Focus anytime to start a Pomodoro session with your cat.'
                    : todoFilter === 'done'
                      ? 'Check off tasks as you finish them to see them here.'
                      : 'Take a cozy break or add your next focus task.'}
                </Text>
                {todos.length === 0 ? (
                  <TactileButton
                    label="Add Detailed To-Do"
                    onPress={openNewTodoModal}
                    variant="sky"
                    size="sm"
                    icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.8} />}
                  />
                ) : null}
              </SoftCard>
            ) : (
              <View style={styles.listStack}>
                {filteredTodos.map((todo) => {
                  const pTone = getPriorityBadgeColors(todo.priority);
                  const dueBadge = todo.dueDayKey
                    ? formatDueBadge(todo.dueDayKey, todayDayKey)
                    : null;

                  return (
                    <SoftCard key={todo.id} lipHeight={3} contentStyle={styles.todoCard}>
                      <Pressable
                        onPress={() => {
                          if (!todo.done) haptics.success();
                          else haptics.select();
                          toggleTodo(todo.id);
                        }}
                        hitSlop={8}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: todo.done }}
                        accessibilityLabel={`Mark ${todo.title} as ${todo.done ? 'incomplete' : 'complete'}`}
                        style={[
                          styles.todoCheckbox,
                          todo.done
                            ? { backgroundColor: colors.sage, borderColor: colors.sageDark }
                            : { backgroundColor: 'transparent', borderColor: colors.borderStrong },
                        ]}
                      >
                        {todo.done ? <Check size={14} color="#FFFFFF" strokeWidth={3.2} /> : null}
                      </Pressable>

                      <Pressable
                        onPress={() => openEditTodoModal(todo)}
                        style={styles.flex}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${todo.title}`}
                      >
                        <Text
                          style={[
                            styles.todoTitle,
                            {
                              color: todo.done ? colors.inkMuted : colors.ink,
                              textDecorationLine: todo.done ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {todo.title}
                        </Text>
                        {todo.note ? (
                          <Text
                            style={[styles.todoNote, { color: colors.inkMuted }]}
                            numberOfLines={1}
                          >
                            {todo.note}
                          </Text>
                        ) : null}

                        <View style={styles.todoBadgesRow}>
                          <View style={[styles.metaChip, { backgroundColor: pTone.bg }]}>
                            <View style={[styles.miniDot, { backgroundColor: pTone.dot }]} />
                            <Text style={[styles.metaChipText, { color: pTone.text }]}>
                              {PRIORITY_LABELS[todo.priority]}
                            </Text>
                          </View>

                          <View style={[styles.metaChip, { backgroundColor: colors.creamMuted }]}>
                            <Text style={[styles.metaChipText, { color: colors.inkSoft }]}>
                              {CATEGORY_LABELS[todo.category]}
                            </Text>
                          </View>

                          {dueBadge ? (
                            <View
                              style={[
                                styles.metaChip,
                                {
                                  backgroundColor: dueBadge.overdue
                                    ? colors.dangerSoft
                                    : colors.skySoft,
                                },
                              ]}
                            >
                              <Calendar
                                size={9}
                                color={
                                  dueBadge.overdue
                                    ? isNight
                                      ? colors.danger
                                      : colors.dangerDark
                                    : isNight
                                      ? colors.sky
                                      : colors.skyDark
                                }
                                strokeWidth={2.5}
                              />
                              <Text
                                style={[
                                  styles.metaChipText,
                                  {
                                    color: dueBadge.overdue
                                      ? isNight
                                        ? colors.danger
                                        : colors.dangerDark
                                      : isNight
                                        ? colors.sky
                                        : colors.skyDark,
                                  },
                                ]}
                              >
                                {dueBadge.text}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </Pressable>

                      <View style={styles.todoActionsCol}>
                        {!todo.done ? (
                          <Pressable
                            onPress={() => handleFocusTodo(todo)}
                            accessibilityRole="button"
                            accessibilityLabel={`Focus on ${todo.title}`}
                            style={[styles.focusBtn, { backgroundColor: colors.peachSoft }]}
                          >
                            <Play
                              size={11}
                              color={isNight ? colors.peach : colors.peachDark}
                              fill={isNight ? colors.peach : colors.peachDark}
                            />
                            <Text
                              style={[
                                styles.focusBtnText,
                                { color: isNight ? colors.peach : colors.peachDark },
                              ]}
                            >
                              Focus
                            </Text>
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={() => handleDeleteTodo(todo.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Delete ${todo.title}`}
                          style={styles.deleteIconBtn}
                        >
                          <Trash2 size={15} color={colors.inkMuted} strokeWidth={2.2} />
                        </Pressable>
                      </View>
                    </SoftCard>
                  );
                })}
              </View>
            )}
          </>
        ) : null}

        {/* ==================== REMINDERS SUB-TAB ==================== */}
        {activeTab === 'reminders' ? (
          <>
            {/* Hero "Next Up" Card */}
            {heroReminder ? (() => {
              const style = getReminderTypeStyle(heroReminder.item.type);
              const HeroIcon = style.Icon;
              const badgeLabel =
                heroReminder.occ.daysUntil === 0
                  ? 'TODAY!'
                  : heroReminder.occ.daysUntil === 1
                    ? 'TOMORROW'
                    : `In ${heroReminder.occ.daysUntil} days`;
              return (
                <Pressable onPress={() => openEditReminderModal(heroReminder.item)}>
                  <SoftCard
                    tint={style.bg}
                    borderColor={style.border}
                    lipColor={style.lip}
                    lipHeight={4}
                    contentStyle={styles.heroCard}
                  >
                    <View
                      style={[
                        styles.heroIconWrap,
                        { backgroundColor: colors.creamCard, borderColor: style.border },
                      ]}
                    >
                      <HeroIcon size={28} color={style.fg} strokeWidth={2.3} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={[styles.heroEyebrow, { color: style.fg }]}>NEXT UP</Text>
                      <Text style={[styles.heroTitle, { color: colors.ink }]} numberOfLines={1}>
                        {heroReminder.item.title}
                      </Text>
                      <Text style={[styles.heroSub, { color: colors.inkSoft }]}>
                        {formatPrettyDate(heroReminder.occ.nextDateKey)} • {heroReminder.occ.label}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.heroBadge,
                        {
                          backgroundColor:
                            heroReminder.occ.daysUntil === 0 ? colors.peach : colors.creamCard,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.heroBadgeText,
                          { color: heroReminder.occ.daysUntil === 0 ? '#FFFFFF' : style.fg },
                        ]}
                      >
                        {badgeLabel}
                      </Text>
                    </View>
                  </SoftCard>
                </Pressable>
              );
            })() : null}

            {/* Empty State */}
            {reminders.length === 0 ? (
              <SoftCard contentStyle={styles.emptyCard} lipHeight={4}>
                <View style={[styles.emptyIconCircle, { backgroundColor: colors.blushSoft }]}>
                  <Cake
                    size={28}
                    color={isNight ? colors.blush : colors.blushDark}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                  Never miss a special day
                </Text>
                <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                  Save birthdays, anniversaries, and custom events with automatic yearly countdowns.
                </Text>
                <TactileButton
                  label="Add Reminder"
                  onPress={openNewReminderModal}
                  variant="blush"
                  size="sm"
                  icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.8} />}
                />
              </SoftCard>
            ) : (
              <View style={styles.notesSectionsWrap}>
                {upcomingReminders.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionEyebrow, { color: colors.inkMuted }]}>
                      UPCOMING
                    </Text>
                    <View style={styles.listStack}>
                      {upcomingReminders.map(({ item }) => renderReminderCard(item))}
                    </View>
                  </View>
                ) : null}

                {pastReminders.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionEyebrow, { color: colors.inkMuted }]}>
                      PAST EVENTS
                    </Text>
                    <View style={styles.listStack}>
                      {pastReminders.map(({ item }) => renderReminderCard(item))}
                    </View>
                  </View>
                ) : null}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

      {/* ==================== NOTE EDITOR MODAL ==================== */}
      <Modal
        visible={noteModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNoteModalVisible(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.flex} onPress={() => setNoteModalVisible(false)} />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: getNoteColorStyle(noteColor, colors, isNight).bg,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingNoteId ? 'Edit Note' : 'New Note'}
              </Text>
              <View style={styles.modalHeaderActions}>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setNotePinned((p) => !p);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={notePinned ? 'Unpin note' : 'Pin note'}
                  style={[
                    styles.sheetIconBtn,
                    {
                      backgroundColor: notePinned ? colors.peachSoft : colors.creamCard,
                      borderColor: notePinned ? colors.peach : colors.border,
                    },
                  ]}
                >
                  {notePinned ? (
                    <PinOff
                      size={17}
                      color={isNight ? colors.peach : colors.peachDark}
                      strokeWidth={2.4}
                    />
                  ) : (
                    <Pin size={17} color={colors.inkSoft} strokeWidth={2.4} />
                  )}
                </Pressable>

                {editingNoteId ? (
                  <>
                    <Pressable
                      onPress={handleDuplicateNote}
                      accessibilityRole="button"
                      accessibilityLabel="Duplicate note"
                      style={[
                        styles.sheetIconBtn,
                        { backgroundColor: colors.creamCard, borderColor: colors.border },
                      ]}
                    >
                      <Copy size={16} color={colors.inkSoft} strokeWidth={2.4} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteNote(editingNoteId)}
                      accessibilityRole="button"
                      accessibilityLabel="Delete note"
                      style={[
                        styles.sheetIconBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                    >
                      <Trash2
                        size={16}
                        color={isNight ? colors.danger : colors.dangerDark}
                        strokeWidth={2.4}
                      />
                    </Pressable>
                  </>
                ) : null}

                <Pressable
                  onPress={() => setNoteModalVisible(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Close editor"
                  style={[
                    styles.sheetIconBtn,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <X size={17} color={colors.inkSoft} strokeWidth={2.6} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              <TextInput
                value={noteTitle}
                onChangeText={setNoteTitle}
                placeholder="Title"
                placeholderTextColor={colors.inkMuted}
                style={[styles.noteEditorTitle, { color: colors.ink }]}
              />

              <TextInput
                value={noteBody}
                onChangeText={setNoteBody}
                placeholder="Write a thought, idea, or journal snippet..."
                placeholderTextColor={colors.inkMuted}
                style={[styles.noteEditorBody, { color: colors.inkSoft }]}
                multiline
                textAlignVertical="top"
              />

              {/* Checklist toggle + builder */}
              <View style={styles.checklistHeaderRow}>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    setNoteChecklistMode((v) => !v);
                  }}
                  style={[
                    styles.modeToggleChip,
                    {
                      backgroundColor: noteChecklistMode ? colors.sageSoft : colors.creamCard,
                      borderColor: noteChecklistMode ? colors.sage : colors.border,
                    },
                  ]}
                >
                  <ListChecks
                    size={15}
                    color={
                      noteChecklistMode
                        ? isNight
                          ? colors.sage
                          : colors.sageDark
                        : colors.inkSoft
                    }
                    strokeWidth={2.4}
                  />
                  <Text
                    style={[
                      styles.modeToggleChipText,
                      {
                        color: noteChecklistMode
                          ? isNight
                            ? colors.sage
                            : colors.sageDark
                          : colors.inkSoft,
                      },
                    ]}
                  >
                    {noteChecklistMode ? 'Checklist On' : 'Add Checklist'}
                  </Text>
                </Pressable>
              </View>

              {noteChecklistMode || noteChecklist.length > 0 ? (
                <View
                  style={[
                    styles.editorSectionBox,
                    { backgroundColor: 'rgba(128,128,128,0.08)', borderColor: colors.border },
                  ]}
                >
                  {noteChecklist.map((item) => (
                    <View key={item.id} style={styles.builderRow}>
                      <Pressable
                        onPress={() => {
                          haptics.select();
                          setNoteChecklist((prev) =>
                            prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)),
                          );
                        }}
                        style={[
                          styles.noteCheckBox,
                          item.done
                            ? { backgroundColor: colors.sage, borderColor: colors.sageDark }
                            : { backgroundColor: 'transparent', borderColor: colors.inkMuted },
                        ]}
                      >
                        {item.done ? <Check size={10} color="#FFFFFF" strokeWidth={3.2} /> : null}
                      </Pressable>
                      <TextInput
                        value={item.text}
                        onChangeText={(txt) =>
                          setNoteChecklist((prev) =>
                            prev.map((c) => (c.id === item.id ? { ...c, text: txt } : c)),
                          )
                        }
                        style={[
                          styles.builderInput,
                          {
                            color: item.done ? colors.inkMuted : colors.ink,
                            textDecorationLine: item.done ? 'line-through' : 'none',
                          },
                        ]}
                      />
                      <Pressable
                        onPress={() => {
                          haptics.tap();
                          setNoteChecklist((prev) => prev.filter((c) => c.id !== item.id));
                        }}
                        hitSlop={6}
                      >
                        <X size={15} color={colors.inkMuted} strokeWidth={2.5} />
                      </Pressable>
                    </View>
                  ))}

                  <View style={styles.builderAddRow}>
                    <Plus size={15} color={colors.inkMuted} strokeWidth={2.6} />
                    <TextInput
                      value={newChecklistText}
                      onChangeText={setNewChecklistText}
                      placeholder="Add checklist item..."
                      placeholderTextColor={colors.inkMuted}
                      style={[styles.builderInput, { color: colors.ink }]}
                      returnKeyType="done"
                      onSubmitEditing={appendChecklistItem}
                    />
                    {newChecklistText.trim() ? (
                      <Pressable
                        onPress={appendChecklistItem}
                        style={[styles.inlineAddBtn, { backgroundColor: colors.sage }]}
                      >
                        <Text style={styles.inlineAddBtnText}>Add</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {/* Labels */}
              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>LABELS</Text>
              <View style={styles.labelsWrap}>
                {noteLabels.map((lbl) => (
                  <Pressable
                    key={lbl}
                    onPress={() => {
                      haptics.tap();
                      setNoteLabels((prev) => prev.filter((l) => l !== lbl));
                    }}
                    style={[
                      styles.editableLabelChip,
                      { backgroundColor: colors.creamCard, borderColor: colors.border },
                    ]}
                  >
                    <Tag size={11} color={colors.inkSoft} strokeWidth={2.4} />
                    <Text style={[styles.editableLabelText, { color: colors.ink }]}>{lbl}</Text>
                    <X size={12} color={colors.inkMuted} strokeWidth={2.5} />
                  </Pressable>
                ))}
              </View>
              <View
                style={[
                  styles.inputShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={newLabelInput}
                  onChangeText={setNewLabelInput}
                  placeholder="Add labels (comma-separated)..."
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, { color: colors.ink }]}
                  returnKeyType="done"
                  onSubmitEditing={handleAddLabelFromInput}
                />
                {newLabelInput.trim() ? (
                  <Pressable
                    onPress={handleAddLabelFromInput}
                    style={[styles.inlineAddBtn, { backgroundColor: colors.peach }]}
                  >
                    <Text style={styles.inlineAddBtnText}>Add</Text>
                  </Pressable>
                ) : null}
              </View>

              {/* Quick-pick existing labels */}
              {allUniqueLabels.some(
                (lbl) => !noteLabels.some((n) => n.toLowerCase() === lbl.toLowerCase()),
              ) ? (
                <View style={styles.suggestRow}>
                  {allUniqueLabels
                    .filter(
                      (lbl) => !noteLabels.some((n) => n.toLowerCase() === lbl.toLowerCase()),
                    )
                    .slice(0, 6)
                    .map((lbl) => (
                      <Pressable
                        key={lbl}
                        onPress={() => {
                          haptics.select();
                          setNoteLabels((prev) => [...prev, lbl]);
                        }}
                        style={[
                          styles.suggestChip,
                          { backgroundColor: colors.creamMuted, borderColor: colors.border },
                        ]}
                      >
                        <Text style={[styles.suggestChipText, { color: colors.inkSoft }]}>
                          + {lbl}
                        </Text>
                      </Pressable>
                    ))}
                </View>
              ) : null}

              {/* Color dot picker */}
              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>CARD COLOR</Text>
              <View style={styles.colorRow}>
                {NOTE_COLORS.map((c) => {
                  const tone = getNoteColorStyle(c, colors, isNight);
                  const selected = noteColor === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => {
                        haptics.select();
                        setNoteColor(c);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${c} color`}
                      accessibilityState={{ selected }}
                      style={[
                        styles.colorDotOuter,
                        {
                          borderColor: selected ? colors.ink : colors.borderStrong,
                        },
                      ]}
                    >
                      <View style={[styles.colorDotInner, { backgroundColor: tone.swatch }]}>
                        {selected ? (
                          <Check
                            size={14}
                            color={isNight && c === 'cream' ? '#FFFFFF' : '#3A2B24'}
                            strokeWidth={3.2}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TactileButton
                label={editingNoteId ? 'Save Changes' : 'Save Note'}
                onPress={handleSaveNote}
                variant="peach"
                fullWidth
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ==================== TO-DO EDITOR MODAL ==================== */}
      <Modal
        visible={todoModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTodoModalVisible(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.flex} onPress={() => setTodoModalVisible(false)} />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.cream, borderColor: colors.borderStrong },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingTodoId ? 'Edit To-Do' : 'New To-Do'}
              </Text>
              <View style={styles.modalHeaderActions}>
                {editingTodoId ? (
                  <Pressable
                    onPress={() => handleDeleteTodo(editingTodoId)}
                    style={[
                      styles.sheetIconBtn,
                      { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                    ]}
                  >
                    <Trash2
                      size={16}
                      color={isNight ? colors.danger : colors.dangerDark}
                      strokeWidth={2.4}
                    />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setTodoModalVisible(false)}
                  style={[
                    styles.sheetIconBtn,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <X size={17} color={colors.inkSoft} strokeWidth={2.6} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>TASK</Text>
              <View
                style={[
                  styles.inputShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={todoTitle}
                  onChangeText={(txt) => {
                    setTodoTitle(txt);
                    if (todoError) setTodoError(null);
                  }}
                  placeholder="What needs to get done?"
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, { color: colors.ink }]}
                />
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>
                NOTES (OPTIONAL)
              </Text>
              <View
                style={[
                  styles.inputShell,
                  styles.multilineShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={todoNote}
                  onChangeText={setTodoNote}
                  placeholder="Add helpful context or links..."
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, styles.multilineInput, { color: colors.ink }]}
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>PRIORITY</Text>
              <View style={styles.optionRow}>
                {PRIORITIES.map((p) => {
                  const tone = getPriorityBadgeColors(p);
                  const selected = todoPriority === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => {
                        haptics.select();
                        setTodoPriority(p);
                      }}
                      style={[
                        styles.optionPill,
                        {
                          backgroundColor: selected ? tone.bg : colors.creamCard,
                          borderColor: selected ? tone.dot : colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.priorityDot, { backgroundColor: tone.dot }]} />
                      <Text
                        style={[
                          styles.optionPillText,
                          { color: selected ? tone.text : colors.inkSoft },
                        ]}
                      >
                        {PRIORITY_LABELS[p]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>CATEGORY</Text>
              <View style={styles.wrapOptionRow}>
                {CATEGORIES.map((cat) => {
                  const selected = todoCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        haptics.select();
                        setTodoCategory(cat);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: selected ? colors.skySoft : colors.creamCard,
                          borderColor: selected ? colors.sky : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: selected
                              ? isNight
                                ? colors.sky
                                : colors.skyDark
                              : colors.inkSoft,
                          },
                        ]}
                      >
                        {CATEGORY_LABELS[cat]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>DUE DATE</Text>
              <View style={styles.wrapOptionRow}>
                {(
                  [
                    { label: 'Today', value: todayDayKey },
                    { label: 'Tomorrow', value: shiftDayKey(todayDayKey, 1) },
                    { label: '+7 days', value: shiftDayKey(todayDayKey, 7) },
                    { label: 'None', value: '' },
                  ] as const
                ).map((preset) => {
                  const active = todoDueInput.trim() === preset.value;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() => {
                        haptics.select();
                        setTodoDueInput(preset.value);
                        if (todoError) setTodoError(null);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? colors.peachSoft : colors.creamCard,
                          borderColor: active ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: active
                              ? isNight
                                ? colors.peach
                                : colors.peachDark
                              : colors.inkSoft,
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View
                style={[
                  styles.inputShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Calendar size={16} color={colors.inkMuted} strokeWidth={2.4} />
                <TextInput
                  value={todoDueInput}
                  onChangeText={(txt) => {
                    setTodoDueInput(txt);
                    if (todoError) setTodoError(null);
                  }}
                  placeholder="YYYY-MM-DD (optional)"
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, { color: colors.ink }]}
                  autoCapitalize="none"
                />
              </View>

              {todoError ? (
                <Text
                  style={[
                    styles.errorText,
                    { color: isNight ? colors.danger : colors.dangerDark },
                  ]}
                >
                  {todoError}
                </Text>
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TactileButton
                label={editingTodoId ? 'Save To-Do' : 'Add To-Do'}
                onPress={handleSaveTodo}
                variant="peach"
                fullWidth
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ==================== REMINDER EDITOR MODAL ==================== */}
      <Modal
        visible={reminderModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReminderModalVisible(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.flex} onPress={() => setReminderModalVisible(false)} />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.cream, borderColor: colors.borderStrong },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {editingReminderId ? 'Edit Reminder' : 'New Reminder'}
              </Text>
              <View style={styles.modalHeaderActions}>
                {editingReminderId ? (
                  <Pressable
                    onPress={() => handleDeleteReminder(editingReminderId)}
                    style={[
                      styles.sheetIconBtn,
                      { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                    ]}
                  >
                    <Trash2
                      size={16}
                      color={isNight ? colors.danger : colors.dangerDark}
                      strokeWidth={2.4}
                    />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setReminderModalVisible(false)}
                  style={[
                    styles.sheetIconBtn,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <X size={17} color={colors.inkSoft} strokeWidth={2.6} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>TYPE</Text>
              <View style={styles.optionRow}>
                {REMINDER_TYPES.map((t) => {
                  const style = getReminderTypeStyle(t);
                  const TypeIcon = style.Icon;
                  const selected = remType === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => handleSelectReminderType(t)}
                      style={[
                        styles.optionPill,
                        {
                          backgroundColor: selected ? style.bg : colors.creamCard,
                          borderColor: selected ? style.border : colors.border,
                        },
                      ]}
                    >
                      <TypeIcon
                        size={14}
                        color={selected ? style.fg : colors.inkMuted}
                        strokeWidth={2.4}
                      />
                      <Text
                        style={[
                          styles.optionPillText,
                          { color: selected ? style.fg : colors.inkSoft },
                        ]}
                      >
                        {REMINDER_TYPE_LABELS[t]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>TITLE</Text>
              <View
                style={[
                  styles.inputShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={remTitle}
                  onChangeText={(txt) => {
                    setRemTitle(txt);
                    if (remError) setRemError(null);
                  }}
                  placeholder={
                    remType === 'birthday'
                      ? "Mom's Birthday"
                      : remType === 'anniversary'
                        ? 'Our Anniversary'
                        : 'Dentist Appointment'
                  }
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, { color: colors.ink }]}
                />
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>
                DATE (YYYY-MM-DD)
              </Text>
              <View style={styles.wrapOptionRow}>
                {(
                  [
                    { label: 'Today', value: todayDayKey },
                    { label: 'Tomorrow', value: shiftDayKey(todayDayKey, 1) },
                    { label: 'Next month', value: getNextMonthDayKey(todayDayKey) },
                  ] as const
                ).map((preset) => {
                  const active = remDateInput.trim() === preset.value;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() => {
                        haptics.select();
                        setRemDateInput(preset.value);
                        if (remError) setRemError(null);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? colors.peachSoft : colors.creamCard,
                          borderColor: active ? colors.peach : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: active
                              ? isNight
                                ? colors.peach
                                : colors.peachDark
                              : colors.inkSoft,
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View
                style={[
                  styles.inputShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Calendar size={16} color={colors.inkMuted} strokeWidth={2.4} />
                <TextInput
                  value={remDateInput}
                  onChangeText={(txt) => {
                    setRemDateInput(txt);
                    if (remError) setRemError(null);
                  }}
                  placeholder="1998-05-14"
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, { color: colors.ink }]}
                  autoCapitalize="none"
                />
              </View>
              {isValidDayKey(remDateInput) ? (
                <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                  {formatPrettyDate(remDateInput)}
                  {remType === 'birthday' && remRecurring
                    ? ' • Use birth year to show turning age automatically'
                    : ''}
                </Text>
              ) : null}

              {/* Repeat every year switch */}
              <View
                style={[
                  styles.switchCard,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <View style={styles.switchLeft}>
                  <View style={[styles.switchIcon, { backgroundColor: colors.lavenderSoft }]}>
                    <Repeat
                      size={16}
                      color={isNight ? colors.lavender : colors.lavenderDark}
                      strokeWidth={2.4}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.switchTitle, { color: colors.ink }]}>
                      Repeat every year
                    </Text>
                    <Text style={[styles.switchSub, { color: colors.inkMuted }]}>
                      Great for birthdays & anniversaries
                    </Text>
                  </View>
                </View>
                <Switch
                  value={remRecurring}
                  onValueChange={(val) => {
                    haptics.select();
                    setRemRecurring(val);
                  }}
                  trackColor={{ false: colors.creamMuted, true: colors.peach }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text style={[styles.editorLabel, { color: colors.inkMuted }]}>
                NOTE (OPTIONAL)
              </Text>
              <View
                style={[
                  styles.inputShell,
                  styles.multilineShell,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={remNote}
                  onChangeText={setRemNote}
                  placeholder="Gift ideas, dinner reservation, etc..."
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.flexInput, styles.multilineInput, { color: colors.ink }]}
                  multiline
                  textAlignVertical="top"
                />
              </View>

              {remError ? (
                <Text
                  style={[
                    styles.errorText,
                    { color: isNight ? colors.danger : colors.dangerDark },
                  ]}
                >
                  {remError}
                </Text>
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TactileButton
                label={editingReminderId ? 'Save Changes' : 'Add Reminder'}
                onPress={handleSaveReminder}
                variant={remType === 'birthday' ? 'blush' : remType === 'anniversary' ? 'lavender' : 'sky'}
                fullWidth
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

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm + 2,
    gap: 12,
  },
  iconHeaderBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 1,
  },
  addHeaderOuter: {
    borderRadius: 14,
    paddingBottom: 3,
  },
  addHeaderInner: {
    width: 40,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 3-way Segmented Switcher
  switcherWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm + 2,
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  switcherBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  switcherLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxxl,
    gap: 12,
  },

  // Search & Labels
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    paddingVertical: 0,
  },
  viewToggleBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  filterChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },

  // Notes sections & masonry grid
  notesSectionsWrap: {
    gap: 16,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 2,
  },
  sectionEyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.9,
    paddingLeft: 2,
  },
  masonryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  masonryCol: {
    flex: 1,
    gap: 10,
  },
  listStack: {
    gap: 10,
  },
  noteCardPressable: {
    width: '100%',
  },
  noteCardInner: {
    padding: 13,
    gap: 7,
  },
  noteCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  noteCardTitle: {
    flex: 1,
    fontFamily: fonts.black,
    fontSize: 15,
    lineHeight: 20,
  },
  pinBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteCardBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  noteChecklistWrap: {
    gap: 5,
    marginTop: 2,
  },
  noteChecklistRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  noteCheckBox: {
    width: 16,
    height: 16,
    borderRadius: 5,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  noteCheckText: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    lineHeight: 17,
  },
  moreHint: {
    fontFamily: fonts.bold,
    fontSize: 11,
    paddingLeft: 23,
  },
  noteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  labelChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    flex: 1,
  },
  noteLabelChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  noteLabelChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  doneRatioText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  // To-Do
  quickAddCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  priorityCycleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityCycleText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },
  quickAddInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14.5,
    paddingVertical: 4,
  },
  quickAddBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  todoFilterPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  clearDoneBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  clearDoneText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },
  todoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  todoCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  todoNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 1,
  },
  todoBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  metaChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
  },
  todoActionsCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  focusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  focusBtnText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
  },
  deleteIconBtn: {
    padding: 4,
  },

  // Reminders
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontFamily: fonts.black,
    fontSize: 17,
    marginTop: 1,
  },
  heroSub: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  heroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  heroBadgeText: {
    fontFamily: fonts.black,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 13,
    paddingHorizontal: 12,
  },
  reminderIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTitle: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  reminderMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  reminderDateText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  reminderNote: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    marginTop: 3,
  },
  reminderRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  countdownChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  countdownChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  reminderActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  // Empty States
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 22,
    gap: 10,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: fonts.black,
    fontSize: 18,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 4,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 13, 10, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radii.xl + 4,
    borderTopRightRadius: radii.xl + 4,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  modalTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sheetIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 10,
    paddingBottom: 14,
  },
  modalFooter: {
    paddingTop: 6,
  },
  noteEditorTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
    paddingVertical: 4,
  },
  noteEditorBody: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 84,
    paddingVertical: 2,
  },
  checklistHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modeToggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  modeToggleChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  editorSectionBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 10,
    gap: 8,
  },
  builderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  builderAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  builderInput: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    paddingVertical: 3,
  },
  inlineAddBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  inlineAddBtnText: {
    fontFamily: fonts.extraBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  editorLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 4,
    marginLeft: 2,
  },
  labelsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  editableLabelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  editableLabelText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  suggestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  suggestChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingVertical: 4,
  },
  colorDotOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotInner: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  multilineShell: {
    alignItems: 'flex-start',
    paddingVertical: 10,
    minHeight: 82,
  },
  flexInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14.5,
    paddingVertical: 6,
  },
  multilineInput: {
    minHeight: 62,
    fontFamily: fonts.regular,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  wrapOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  optionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  optionPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  hintText: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginLeft: 2,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
    marginTop: 2,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  switchIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  switchSub: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  errorText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
    marginLeft: 2,
  },
});
