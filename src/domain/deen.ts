// Pure domain data and helpers for Deen reflections, Salah tracking, and Fasting logs.

import { shiftDayKey } from './notes';

// ---------------------------------------------------------------------------
// Curated Authentic Quran Verses (20) & Hadiths (15)
// ---------------------------------------------------------------------------

export type ReflectionKind = 'quran' | 'hadith';
export type ReflectionKindFilter = 'all' | ReflectionKind;

export interface DailyReflection {
  id: string;
  kind: ReflectionKind;
  arabic?: string;
  text: string;
  reference: string;
  theme: string;
}

export const DAILY_REFLECTIONS: readonly DailyReflection[] = [
  // --- 20 Verified Quran Verses ---
  {
    id: 'q-94-5-6',
    kind: 'quran',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    text: 'So truly with hardship comes ease. Truly with hardship comes ease.',
    reference: 'Quran, Ash-Sharh 94:5-6',
    theme: 'Ease',
  },
  {
    id: 'q-2-286',
    kind: 'quran',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    text: 'Allah does not burden a soul beyond what it can bear.',
    reference: 'Quran, Al-Baqarah 2:286',
    theme: 'Strength',
  },
  {
    id: 'q-13-28',
    kind: 'quran',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    text: 'Surely, in the remembrance of Allah do hearts find rest.',
    reference: "Quran, Ar-Ra'd 13:28",
    theme: 'Peace',
  },
  {
    id: 'q-14-7',
    kind: 'quran',
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    text: 'If you are grateful, I will surely increase you in favor.',
    reference: 'Quran, Ibrahim 14:7',
    theme: 'Gratitude',
  },
  {
    id: 'q-2-152',
    kind: 'quran',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ',
    text: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    reference: 'Quran, Al-Baqarah 2:152',
    theme: 'Remembrance',
  },
  {
    id: 'q-65-3',
    kind: 'quran',
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    text: 'And whoever puts their trust in Allah, then He is sufficient for them.',
    reference: 'Quran, At-Talaq 65:3',
    theme: 'Trust',
  },
  {
    id: 'q-2-153',
    kind: 'quran',
    arabic: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    text: 'O you who believe, seek help through patience and prayer. Indeed, Allah is with the patient.',
    reference: 'Quran, Al-Baqarah 2:153',
    theme: 'Patience',
  },
  {
    id: 'q-3-139',
    kind: 'quran',
    text: 'So do not weaken and do not grieve, and you will be superior if you are believers.',
    reference: "Quran, Ali 'Imran 3:139",
    theme: 'Courage',
  },
  {
    id: 'q-93-3',
    kind: 'quran',
    arabic: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ',
    text: 'Your Lord has neither forsaken you nor is He displeased with you.',
    reference: 'Quran, Ad-Duha 93:3',
    theme: 'Comfort',
  },
  {
    id: 'q-93-5',
    kind: 'quran',
    arabic: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    text: 'And your Lord is going to give you, and you will be satisfied.',
    reference: 'Quran, Ad-Duha 93:5',
    theme: 'Hope',
  },
  {
    id: 'q-39-53',
    kind: 'quran',
    arabic: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    text: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
    reference: 'Quran, Az-Zumar 39:53',
    theme: 'Mercy',
  },
  {
    id: 'q-40-60',
    kind: 'quran',
    arabic: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
    text: 'Call upon Me; I will respond to you.',
    reference: 'Quran, Ghafir 40:60',
    theme: "Du'a",
  },
  {
    id: 'q-2-186',
    kind: 'quran',
    text: 'And when My servants ask you concerning Me — indeed, I am near. I respond to the call of the caller when they call upon Me.',
    reference: 'Quran, Al-Baqarah 2:186',
    theme: 'Nearness',
  },
  {
    id: 'q-20-114',
    kind: 'quran',
    arabic: 'رَّبِّ زِدْنِي عِلْمًا',
    text: 'My Lord, increase me in knowledge.',
    reference: 'Quran, Ta-Ha 20:114',
    theme: 'Knowledge',
  },
  {
    id: 'q-57-4',
    kind: 'quran',
    arabic: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ',
    text: 'And He is with you wherever you are. And Allah is Seeing of what you do.',
    reference: 'Quran, Al-Hadid 57:4',
    theme: 'Presence',
  },
  {
    id: 'q-65-2',
    kind: 'quran',
    text: 'And whoever is mindful of Allah, He will make for them a way out.',
    reference: 'Quran, At-Talaq 65:2',
    theme: 'Relief',
  },
  {
    id: 'q-16-97',
    kind: 'quran',
    text: 'Whoever does righteousness, whether male or female, while being a believer — We will surely grant them a good life.',
    reference: 'Quran, An-Nahl 16:97',
    theme: 'Purpose',
  },
  {
    id: 'q-28-24',
    kind: 'quran',
    arabic: 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    text: 'My Lord, indeed I am in need of whatever good You send down to me.',
    reference: 'Quran, Al-Qasas 28:24',
    theme: 'Humility',
  },
  {
    id: 'q-3-159',
    kind: 'quran',
    text: 'And when you have decided, then rely upon Allah. Indeed, Allah loves those who rely upon Him.',
    reference: "Quran, Ali 'Imran 3:159",
    theme: 'Reliance',
  },
  {
    id: 'q-55-13',
    kind: 'quran',
    arabic: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ',
    text: 'So which of the favors of your Lord would you deny?',
    reference: 'Quran, Ar-Rahman 55:13',
    theme: 'Gratitude',
  },

  // --- 15 Authentic Hadiths ---
  {
    id: 'h-intentions',
    kind: 'hadith',
    text: 'Actions are judged only by intentions, and every person will have only what they intended.',
    reference: 'Sahih al-Bukhari 1, Sahih Muslim 1907',
    theme: 'Intention',
  },
  {
    id: 'h-smile',
    kind: 'hadith',
    text: 'Your smiling in the face of your brother is an act of charity.',
    reference: "Jami' at-Tirmidhi 1956",
    theme: 'Kindness',
  },
  {
    id: 'h-ease',
    kind: 'hadith',
    text: 'Make things easy and do not make them difficult; cheer people up and do not drive them away.',
    reference: 'Sahih al-Bukhari 69, Sahih Muslim 1734',
    theme: 'Gentleness',
  },
  {
    id: 'h-consistent',
    kind: 'hadith',
    text: 'The most beloved deeds to Allah are those done consistently, even if they are small.',
    reference: 'Sahih al-Bukhari 6464, Sahih Muslim 783',
    theme: 'Consistency',
  },
  {
    id: 'h-gratitude',
    kind: 'hadith',
    text: 'Whoever does not thank people has not thanked Allah.',
    reference: "Jami' at-Tirmidhi 1954",
    theme: 'Gratitude',
  },
  {
    id: 'h-wealth',
    kind: 'hadith',
    text: 'Richness is not having many possessions, but rather true richness is contentment of the soul.',
    reference: 'Sahih al-Bukhari 6446, Sahih Muslim 1051',
    theme: 'Contentment',
  },
  {
    id: 'h-mercy',
    kind: 'hadith',
    text: 'The merciful are shown mercy by the Most Merciful. Show mercy to those on earth, and the One in the heavens will show mercy to you.',
    reference: "Jami' at-Tirmidhi 1924",
    theme: 'Mercy',
  },
  {
    id: 'h-character',
    kind: 'hadith',
    text: 'The best among you are those who have the best manners and character.',
    reference: 'Sahih al-Bukhari 3559',
    theme: 'Character',
  },
  {
    id: 'h-anger',
    kind: 'hadith',
    text: 'The strong person is not the one who can overpower others in wrestling; rather, the strong person is the one who controls themselves when angry.',
    reference: 'Sahih al-Bukhari 6114, Sahih Muslim 2609',
    theme: 'Self-Control',
  },
  {
    id: 'h-knowledge',
    kind: 'hadith',
    text: 'Whoever takes a path in search of knowledge, Allah will make easy for them a path to Paradise.',
    reference: 'Sahih Muslim 2699',
    theme: 'Knowledge',
  },
  {
    id: 'h-kindness',
    kind: 'hadith',
    text: 'Kindness is not to be found in anything without beautifying it, and it is not removed from anything without leaving it flawed.',
    reference: 'Sahih Muslim 2594',
    theme: 'Kindness',
  },
  {
    id: 'h-brotherhood',
    kind: 'hadith',
    text: 'None of you truly believes until you love for your brother what you love for yourself.',
    reference: 'Sahih al-Bukhari 13, Sahih Muslim 45',
    theme: 'Brotherhood',
  },
  {
    id: 'h-good-word',
    kind: 'hadith',
    text: 'A good word is an act of charity.',
    reference: 'Sahih al-Bukhari 2989, Sahih Muslim 1009',
    theme: 'Speech',
  },
  {
    id: 'h-leave-concern',
    kind: 'hadith',
    text: "Part of the perfection of a person's Islam is leaving alone that which does not concern them.",
    reference: "Jami' at-Tirmidhi 2317",
    theme: 'Focus',
  },
  {
    id: 'h-believer-affair',
    kind: 'hadith',
    text: 'How wondrous is the affair of the believer, for all of it is good: if blessed with ease, they are grateful; if tested with hardship, they are patient.',
    reference: 'Sahih Muslim 2999',
    theme: 'Patience',
  },
];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getReflectionPool(kindFilter: ReflectionKindFilter = 'all'): DailyReflection[] {
  if (kindFilter === 'all') return [...DAILY_REFLECTIONS];
  return DAILY_REFLECTIONS.filter((r) => r.kind === kindFilter);
}

export function getDailyReflection(
  dayKey: string,
  kindFilter: ReflectionKindFilter = 'all',
): DailyReflection {
  const pool = getReflectionPool(kindFilter);
  const index = hashString(`${dayKey}:${kindFilter}`) % pool.length;
  return pool[index];
}

export function getRandomReflection(
  excludeId?: string,
  kindFilter: ReflectionKindFilter = 'all',
  seed?: number,
): DailyReflection {
  const basePool = getReflectionPool(kindFilter);
  const candidates =
    excludeId && basePool.length > 1
      ? basePool.filter((r) => r.id !== excludeId)
      : basePool;
  if (seed !== undefined && Number.isFinite(seed)) {
    const normalized = Math.abs(Math.floor(seed));
    return candidates[normalized % candidates.length];
  }
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index];
}

// ---------------------------------------------------------------------------
// Salah Tracker
// ---------------------------------------------------------------------------

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerStatus = 'pending' | 'prayed' | 'late' | 'qada';

export interface PrayerLogEntry {
  status: PrayerStatus;
  sunnah?: boolean;
}

export type DaySalahLog = Record<PrayerName, PrayerLogEntry>;

export interface PrayerMeta {
  name: PrayerName;
  label: string;
  arabic: string;
  hint: string;
}

export const PRAYER_META: readonly PrayerMeta[] = [
  { name: 'fajr', label: 'Fajr', arabic: 'الفجر', hint: 'Before sunrise' },
  { name: 'dhuhr', label: 'Dhuhr', arabic: 'الظهر', hint: 'Midday' },
  { name: 'asr', label: 'Asr', arabic: 'العصر', hint: 'Afternoon' },
  { name: 'maghrib', label: 'Maghrib', arabic: 'المغرب', hint: 'After sunset' },
  { name: 'isha', label: 'Isha', arabic: 'العشاء', hint: 'Night' },
];

const JUMUAH_META: PrayerMeta = {
  name: 'dhuhr',
  label: "Jumu'ah",
  arabic: 'جمعة',
  hint: 'Friday congregational prayer',
};

function getDayOfWeek(dayKey: string): number {
  const parts = dayKey.split('-').map(Number);
  const y = Number.isFinite(parts[0]) ? parts[0] : 1970;
  const m = Number.isFinite(parts[1]) ? parts[1] : 1;
  const d = Number.isFinite(parts[2]) ? parts[2] : 1;
  return new Date(y, m - 1, d).getDay();
}

export function isFridayDayKey(dayKey: string): boolean {
  return getDayOfWeek(dayKey) === 5;
}

export function getPrayerMetaForDay(
  prayerName: PrayerName,
  dayKey: string,
): PrayerMeta {
  if (prayerName === 'dhuhr' && isFridayDayKey(dayKey)) {
    return JUMUAH_META;
  }
  return PRAYER_META.find((meta) => meta.name === prayerName) ?? PRAYER_META[0];
}

export function createEmptyDaySalah(): DaySalahLog {
  return {
    fajr: { status: 'pending' },
    dhuhr: { status: 'pending' },
    asr: { status: 'pending' },
    maghrib: { status: 'pending' },
    isha: { status: 'pending' },
  };
}

export function setPrayerStatus(
  salahByDay: Record<string, DaySalahLog>,
  dayKey: string,
  prayer: PrayerName,
  status: PrayerStatus,
): Record<string, DaySalahLog> {
  const existing = salahByDay[dayKey] ?? createEmptyDaySalah();
  return {
    ...salahByDay,
    [dayKey]: {
      ...existing,
      [prayer]: {
        ...existing[prayer],
        status,
      },
    },
  };
}

export function togglePrayerSunnah(
  salahByDay: Record<string, DaySalahLog>,
  dayKey: string,
  prayer: PrayerName,
): Record<string, DaySalahLog> {
  const existing = salahByDay[dayKey] ?? createEmptyDaySalah();
  return {
    ...salahByDay,
    [dayKey]: {
      ...existing,
      [prayer]: {
        ...existing[prayer],
        sunnah: !existing[prayer].sunnah,
      },
    },
  };
}

export function getDaySalahCount(log: DaySalahLog | undefined): number {
  if (!log) return 0;
  let count = 0;
  for (const meta of PRAYER_META) {
    const status = log[meta.name]?.status;
    if (status === 'prayed' || status === 'late') {
      count += 1;
    }
  }
  return count;
}

export function computeSalahStreak(
  salahByDay: Record<string, DaySalahLog>,
  todayDayKey: string,
): number {
  const todayComplete = getDaySalahCount(salahByDay[todayDayKey]) === 5;
  let cursor = todayComplete ? todayDayKey : shiftDayKey(todayDayKey, -1);

  if (!todayComplete && getDaySalahCount(salahByDay[cursor]) < 5) {
    return 0;
  }

  let streak = 0;
  while (getDaySalahCount(salahByDay[cursor]) === 5) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
    if (streak > 3660) break; // safety guard
  }
  return streak;
}

export interface DaySalahSummary {
  dayKey: string;
  count: number;
  log: DaySalahLog;
}

export function getLast7DaysSalah(
  salahByDay: Record<string, DaySalahLog>,
  todayDayKey: string,
): DaySalahSummary[] {
  const result: DaySalahSummary[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dayKey = shiftDayKey(todayDayKey, offset);
    const log = salahByDay[dayKey] ?? createEmptyDaySalah();
    result.push({
      dayKey,
      count: getDaySalahCount(log),
      log,
    });
  }
  return result;
}

// ---------------------------------------------------------------------------
// Fasting Tracker
// ---------------------------------------------------------------------------

export type FastType =
  | 'ramadan'
  | 'sunnah_mon_thu'
  | 'ayyam_al_beed'
  | 'qada'
  | 'nafl';

export type FastStatus = 'none' | 'intention' | 'fasted';

export interface FastEntry {
  dayKey: string;
  type: FastType;
  status: FastStatus;
  note?: string;
}

export interface FastTypeMeta {
  type: FastType;
  label: string;
  hint: string;
}

export const FAST_TYPE_META: readonly FastTypeMeta[] = [
  { type: 'ramadan', label: 'Ramadan', hint: 'Obligatory fast' },
  { type: 'sunnah_mon_thu', label: 'Mon / Thu', hint: 'Sunnah weekly fast' },
  { type: 'ayyam_al_beed', label: 'White Days', hint: '13th, 14th & 15th Hijri' },
  { type: 'qada', label: 'Qada', hint: 'Make-up fast' },
  { type: 'nafl', label: 'Nafl', hint: 'Voluntary fast' },
];

export function getDefaultFastTypeForDay(dayKey: string): FastType {
  const dow = getDayOfWeek(dayKey);
  return dow === 1 || dow === 4 ? 'sunnah_mon_thu' : 'nafl';
}

export type FastEntryPatch = Partial<Pick<FastEntry, 'type' | 'status' | 'note'>>;

export function setFastEntry(
  fastingByDay: Record<string, FastEntry>,
  dayKey: string,
  patch: FastEntryPatch,
): Record<string, FastEntry> {
  const existing = fastingByDay[dayKey];
  const nextStatus: FastStatus = patch.status ?? existing?.status ?? 'none';

  if (nextStatus === 'none') {
    if (!existing) return fastingByDay;
    const copy = { ...fastingByDay };
    delete copy[dayKey];
    return copy;
  }

  const nextNote =
    patch.note !== undefined ? patch.note.trim() : existing?.note;

  return {
    ...fastingByDay,
    [dayKey]: {
      dayKey,
      type: patch.type ?? existing?.type ?? 'nafl',
      status: nextStatus,
      ...(nextNote ? { note: nextNote } : {}),
    },
  };
}

export function getMonthlyFastCount(
  fastingByDay: Record<string, FastEntry>,
  yearMonth: string,
): number {
  let count = 0;
  for (const entry of Object.values(fastingByDay)) {
    if (entry.status === 'fasted' && entry.dayKey.startsWith(yearMonth)) {
      count += 1;
    }
  }
  return count;
}

export function getTotalFastCount(
  fastingByDay: Record<string, FastEntry>,
): number {
  let count = 0;
  for (const entry of Object.values(fastingByDay)) {
    if (entry.status === 'fasted') count += 1;
  }
  return count;
}

export function getRecentFasts(
  fastingByDay: Record<string, FastEntry>,
  limit = 10,
): FastEntry[] {
  return Object.values(fastingByDay)
    .filter((entry) => entry.status !== 'none')
    .sort((a, b) => (a.dayKey > b.dayKey ? -1 : a.dayKey < b.dayKey ? 1 : 0))
    .slice(0, Math.max(0, limit));
}

// ---------------------------------------------------------------------------
// Monthly Calendar Helpers (Salah & Fasting)
// ---------------------------------------------------------------------------

const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseYearMonth(yearMonth: string): { year: number; month: number } {
  const parts = yearMonth.split('-').map(Number);
  const year = Number.isFinite(parts[0]) ? parts[0] : 1970;
  const rawMonth = Number.isFinite(parts[1]) ? parts[1] : 1;
  const month = Math.min(12, Math.max(1, Math.trunc(rawMonth)));
  return { year, month };
}

function makeDayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const { year, month } = parseYearMonth(yearMonth);
  const shifted = new Date(year, month - 1 + deltaMonths, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

export function formatYearMonth(yearMonth: string): string {
  const { year, month } = parseYearMonth(yearMonth);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export type SalahDayTone = 'empty' | 'ontime' | 'late' | 'qada' | 'partial';

export interface SalahCalendarCell {
  dayKey: string | null;
  dayNumber: number | null;
  isToday: boolean;
  isFuture: boolean;
  prayedCount: number;
  lateCount: number;
  qadaCount: number;
  totalLogged: number;
  statuses: Record<PrayerName, PrayerStatus>;
  tone: SalahDayTone;
}

export interface SalahMonthSummary {
  yearMonth: string;
  daysInMonth: number;
  leadingEmptyCells: number;
  cells: SalahCalendarCell[];
  onTimePrayers: number;
  latePrayers: number;
  qadaPrayers: number;
  sunnahCount: number;
  completeOnTimeDays: number;
  completeAnyDays: number;
}

function createEmptyPrayerStatuses(): Record<PrayerName, PrayerStatus> {
  return {
    fajr: 'pending',
    dhuhr: 'pending',
    asr: 'pending',
    maghrib: 'pending',
    isha: 'pending',
  };
}

export function getMonthSalahCalendar(
  salahByDay: Record<string, DaySalahLog>,
  yearMonth: string,
  todayDayKey: string,
): SalahMonthSummary {
  const { year, month } = parseYearMonth(yearMonth);
  const normalizedYearMonth = `${year}-${String(month).padStart(2, '0')}`;
  const daysInMonth = new Date(year, month, 0).getDate();
  const leadingEmptyCells = new Date(year, month - 1, 1).getDay();

  const cells: SalahCalendarCell[] = [];
  for (let i = 0; i < leadingEmptyCells; i += 1) {
    cells.push({
      dayKey: null,
      dayNumber: null,
      isToday: false,
      isFuture: false,
      prayedCount: 0,
      lateCount: 0,
      qadaCount: 0,
      totalLogged: 0,
      statuses: createEmptyPrayerStatuses(),
      tone: 'empty',
    });
  }

  let onTimePrayers = 0;
  let latePrayers = 0;
  let qadaPrayers = 0;
  let sunnahCount = 0;
  let completeOnTimeDays = 0;
  let completeAnyDays = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayKey = makeDayKey(year, month, day);
    const log = salahByDay[dayKey];
    const statuses = createEmptyPrayerStatuses();

    let prayedCount = 0;
    let lateCount = 0;
    let qadaCount = 0;

    if (log) {
      for (const meta of PRAYER_META) {
        const entry = log[meta.name];
        const status: PrayerStatus = entry?.status ?? 'pending';
        statuses[meta.name] = status;
        if (status === 'prayed') prayedCount += 1;
        else if (status === 'late') lateCount += 1;
        else if (status === 'qada') qadaCount += 1;
        if (entry?.sunnah) sunnahCount += 1;
      }
    }

    const totalLogged = prayedCount + lateCount + qadaCount;
    let tone: SalahDayTone = 'empty';
    if (qadaCount > 0) {
      tone = 'qada';
    } else if (prayedCount === 5) {
      tone = 'ontime';
    } else if (prayedCount + lateCount === 5 && lateCount > 0) {
      tone = 'late';
    } else if (totalLogged > 0) {
      tone = 'partial';
    }

    onTimePrayers += prayedCount;
    latePrayers += lateCount;
    qadaPrayers += qadaCount;
    if (prayedCount === 5) completeOnTimeDays += 1;
    if (prayedCount + lateCount === 5) completeAnyDays += 1;

    cells.push({
      dayKey,
      dayNumber: day,
      isToday: dayKey === todayDayKey,
      isFuture: dayKey > todayDayKey,
      prayedCount,
      lateCount,
      qadaCount,
      totalLogged,
      statuses,
      tone,
    });
  }

  return {
    yearMonth: normalizedYearMonth,
    daysInMonth,
    leadingEmptyCells,
    cells,
    onTimePrayers,
    latePrayers,
    qadaPrayers,
    sunnahCount,
    completeOnTimeDays,
    completeAnyDays,
  };
}

export interface FastingCalendarCell {
  dayKey: string | null;
  dayNumber: number | null;
  isToday: boolean;
  isFuture: boolean;
  status: FastStatus;
  type: FastType | null;
  note?: string;
}

export interface FastingMonthSummary {
  yearMonth: string;
  daysInMonth: number;
  leadingEmptyCells: number;
  cells: FastingCalendarCell[];
  fastedDays: number;
  intentionDays: number;
  byType: Partial<Record<FastType, number>>;
}

export function getMonthFastingCalendar(
  fastingByDay: Record<string, FastEntry>,
  yearMonth: string,
  todayDayKey: string,
): FastingMonthSummary {
  const { year, month } = parseYearMonth(yearMonth);
  const normalizedYearMonth = `${year}-${String(month).padStart(2, '0')}`;
  const daysInMonth = new Date(year, month, 0).getDate();
  const leadingEmptyCells = new Date(year, month - 1, 1).getDay();

  const cells: FastingCalendarCell[] = [];
  for (let i = 0; i < leadingEmptyCells; i += 1) {
    cells.push({
      dayKey: null,
      dayNumber: null,
      isToday: false,
      isFuture: false,
      status: 'none',
      type: null,
    });
  }

  let fastedDays = 0;
  let intentionDays = 0;
  const byType: Partial<Record<FastType, number>> = {};

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayKey = makeDayKey(year, month, day);
    const entry = fastingByDay[dayKey];
    const hasEntry = Boolean(entry && entry.status !== 'none');

    if (hasEntry && entry) {
      if (entry.status === 'fasted') {
        fastedDays += 1;
        byType[entry.type] = (byType[entry.type] ?? 0) + 1;
      } else if (entry.status === 'intention') {
        intentionDays += 1;
      }

      cells.push({
        dayKey,
        dayNumber: day,
        isToday: dayKey === todayDayKey,
        isFuture: dayKey > todayDayKey,
        status: entry.status,
        type: entry.type,
        ...(entry.note ? { note: entry.note } : {}),
      });
    } else {
      cells.push({
        dayKey,
        dayNumber: day,
        isToday: dayKey === todayDayKey,
        isFuture: dayKey > todayDayKey,
        status: 'none',
        type: null,
      });
    }
  }

  return {
    yearMonth: normalizedYearMonth,
    daysInMonth,
    leadingEmptyCells,
    cells,
    fastedDays,
    intentionDays,
    byType,
  };
}
