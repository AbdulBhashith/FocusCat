export type ThemeId = 'warm-oat' | 'matcha' | 'sakura' | 'blueberry' | 'glass';
export type AppearanceMode = 'day' | 'night';

export interface ThemePalette {
  // Surfaces
  cream: string;
  creamDeep: string;
  creamCard: string;
  creamMuted: string;

  // Borders & Lips
  border: string;
  borderStrong: string;
  lipNeutral: string;

  // Ink
  ink: string;
  inkSoft: string;
  inkMuted: string;
  inkInverse: string;

  // Primary Brand Accent (maps to peach slot across screens)
  peach: string;
  peachDark: string;
  peachSoft: string;
  peachTint: string;

  // Secondary Accents
  sage: string;
  sageDark: string;
  sageSoft: string;

  sky: string;
  skyDark: string;
  skySoft: string;

  honey: string;
  honeyDark: string;
  honeySoft: string;

  lavender: string;
  lavenderDark: string;
  lavenderSoft: string;

  blush: string;
  blushDark: string;
  blushSoft: string;

  // Feedback
  success: string;
  warning: string;
  danger: string;
  dangerDark: string;
  dangerSoft: string;

  // Garden & Walking Track
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  pond: string;
  pondLight: string;
  fence: string;
  fenceDark: string;
  path: string;
  trackBg: string;
  trackBorder: string;
  ringFill: string;
  ringTrackFocus: string;
  ringTrackBreak: string;
  successGrad: readonly [string, string, string];
  shadowColor: string;
  cloudColor: string;
  starOpacity: number;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchBg: string;
  swatchDarkBg: string;
  day: ThemePalette;
  night: ThemePalette;
}

// Default: Warm Oat (exact original FocusCat palette preserved!)
const WARM_OAT_DAY: ThemePalette = {
  cream: '#FFF8F0',
  creamDeep: '#FBF0E2',
  creamCard: '#FFFFFF',
  creamMuted: '#F5E9DA',
  border: '#EFE2D1',
  borderStrong: '#E2CEB6',
  lipNeutral: '#E5D3BD',
  ink: '#3A2B24',
  inkSoft: '#6D584B',
  inkMuted: '#9A8476',
  inkInverse: '#FFFFFF',
  peach: '#FF8A5B',
  peachDark: '#DD6839',
  peachSoft: '#FDECE3',
  peachTint: '#FFF4EE',
  sage: '#7CC491',
  sageDark: '#519665',
  sageSoft: '#EAF6EC',
  sky: '#6EAEE0',
  skyDark: '#4782B3',
  skySoft: '#EAF4FC',
  honey: '#F8C957',
  honeyDark: '#CF9A20',
  honeySoft: '#FFF6DE',
  lavender: '#B39DE0',
  lavenderDark: '#826CB8',
  lavenderSoft: '#F2EEFB',
  blush: '#F499AA',
  blushDark: '#C96679',
  blushSoft: '#FDEEEF',
  success: '#62B379',
  warning: '#EFA93A',
  danger: '#E37368',
  dangerDark: '#BE4E43',
  dangerSoft: '#FDECEB',
  skyTop: '#CFE9FA',
  skyMid: '#E9F4FC',
  skyBottom: '#FFF6EA',
  hillFar: '#CBE8C8',
  hillMid: '#AEDAA9',
  hillNear: '#94CC90',
  pond: '#9AD0EE',
  pondLight: '#C5E7F8',
  fence: '#DFC5A6',
  fenceDark: '#C2A27E',
  path: '#F2E1C8',
  trackBg: '#E8F4FC',
  trackBorder: '#D6E7F2',
  ringFill: '#FFFDF9',
  ringTrackFocus: '#F3E3D2',
  ringTrackBreak: '#DCEFE0',
  successGrad: ['#FFF3DF', '#FFF8F0', '#EAF6EC'],
  shadowColor: '#8B684C',
  cloudColor: '#FFFFFF',
  starOpacity: 0,
};

const WARM_OAT_NIGHT: ThemePalette = {
  cream: '#1F1815',
  creamDeep: '#181210',
  creamCard: '#2D2420',
  creamMuted: '#382D28',
  border: '#443731',
  borderStrong: '#57463E',
  lipNeutral: '#140F0D',
  ink: '#FBF1E6',
  inkSoft: '#D7C4B4',
  inkMuted: '#A89383',
  inkInverse: '#FFFFFF',
  peach: '#FF986B',
  peachDark: '#D16A3E',
  peachSoft: '#432B21',
  peachTint: '#36241C',
  sage: '#78C28E',
  sageDark: '#4D9161',
  sageSoft: '#223628',
  sky: '#7AB8EA',
  skyDark: '#4E86B6',
  skySoft: '#213242',
  honey: '#F9CF68',
  honeyDark: '#C69527',
  honeySoft: '#3D311B',
  lavender: '#BEA8E8',
  lavenderDark: '#866EB8',
  lavenderSoft: '#2F2640',
  blush: '#F49EAE',
  blushDark: '#BF6274',
  blushSoft: '#3D232A',
  success: '#71C487',
  warning: '#F4B852',
  danger: '#E87E74',
  dangerDark: '#B84E44',
  dangerSoft: '#3E2220',
  skyTop: '#1A233A',
  skyMid: '#27304D',
  skyBottom: '#3E3A54',
  hillFar: '#30493B',
  hillMid: '#294435',
  hillNear: '#213A2D',
  pond: '#3A668A',
  pondLight: '#6193B8',
  fence: '#7C614D',
  fenceDark: '#594435',
  path: '#6E5A4C',
  trackBg: '#232B42',
  trackBorder: '#3C4663',
  ringFill: '#29211D',
  ringTrackFocus: '#473832',
  ringTrackBreak: '#2A4032',
  successGrad: ['#2B211C', '#1F1815', '#1C2C23'],
  shadowColor: '#000000',
  cloudColor: '#4A5575',
  starOpacity: 1,
};

const MATCHA_DAY: ThemePalette = {
  ...WARM_OAT_DAY,
  cream: '#F3F8F1',
  creamDeep: '#E7F0E3',
  creamCard: '#FFFFFF',
  creamMuted: '#E4EDE0',
  border: '#D6E4D1',
  borderStrong: '#C2D5BB',
  lipNeutral: '#C7DAC0',
  ink: '#243429',
  inkSoft: '#4E6655',
  inkMuted: '#7A9381',
  peach: '#65B47B',
  peachDark: '#428A57',
  peachSoft: '#E2F3E7',
  peachTint: '#EDF8F0',
  sky: '#66A7D1',
  skyDark: '#407CA3',
  skySoft: '#E6F3FA',
  ringTrackFocus: '#D4E6D6',
  trackBg: '#E3F2E8',
  trackBorder: '#CBE3D3',
  successGrad: ['#E5F5E7', '#F3F8F1', '#FFF6E0'],
};

const MATCHA_NIGHT: ThemePalette = {
  ...WARM_OAT_NIGHT,
  cream: '#151E18',
  creamDeep: '#101712',
  creamCard: '#202D24',
  creamMuted: '#28382D',
  border: '#324538',
  borderStrong: '#405747',
  lipNeutral: '#0D130F',
  ink: '#EDF6EE',
  inkSoft: '#BED1C2',
  inkMuted: '#88A38F',
  peach: '#7BC990',
  peachDark: '#4D9662',
  peachSoft: '#223A2A',
  peachTint: '#1D3023',
  ringFill: '#1C2820',
  ringTrackFocus: '#304637',
  trackBg: '#1B2A26',
  trackBorder: '#2E453D',
  successGrad: ['#1B2B22', '#151E18', '#2A291C'],
};

const SAKURA_DAY: ThemePalette = {
  ...WARM_OAT_DAY,
  cream: '#FFF4F6',
  creamDeep: '#FBE8EC',
  creamCard: '#FFFFFF',
  creamMuted: '#F6E2E7',
  border: '#F0D5DC',
  borderStrong: '#E4BFCA',
  lipNeutral: '#E6C2CC',
  ink: '#3A262D',
  inkSoft: '#73535E',
  inkMuted: '#A17F8B',
  peach: '#EB839E',
  peachDark: '#C45976',
  peachSoft: '#FCE6EC',
  peachTint: '#FFF0F4',
  sage: '#78BF96',
  sageDark: '#4C9169',
  sageSoft: '#E8F6EE',
  ringTrackFocus: '#F2D6DE',
  trackBg: '#FDECF2',
  trackBorder: '#F2D3DE',
  skyTop: '#FCE1EA',
  skyMid: '#FFF0F5',
  skyBottom: '#FFF8F2',
  successGrad: ['#FFE6EE', '#FFF4F6', '#F1ECFB'],
};

const SAKURA_NIGHT: ThemePalette = {
  ...WARM_OAT_NIGHT,
  cream: '#21171D',
  creamDeep: '#191116',
  creamCard: '#30222A',
  creamMuted: '#3B2B34',
  border: '#483440',
  borderStrong: '#5C4251',
  lipNeutral: '#140E11',
  ink: '#FCEEF3',
  inkSoft: '#D9BCC7',
  inkMuted: '#AA8896',
  peach: '#F294AE',
  peachDark: '#C25F7B',
  peachSoft: '#452431',
  peachTint: '#361E28',
  ringFill: '#2B1F26',
  ringTrackFocus: '#4A313D',
  trackBg: '#2C2135',
  trackBorder: '#473654',
  successGrad: ['#311F29', '#21171D', '#271E38'],
};

const BLUEBERRY_DAY: ThemePalette = {
  ...WARM_OAT_DAY,
  cream: '#F3F7FD',
  creamDeep: '#E7EEF9',
  creamCard: '#FFFFFF',
  creamMuted: '#E5EDF8',
  border: '#D5E0F0',
  borderStrong: '#BFCFDF',
  lipNeutral: '#C3D3E8',
  ink: '#243040',
  inkSoft: '#51637A',
  inkMuted: '#7F91A8',
  peach: '#6CA5E3',
  peachDark: '#447BB8',
  peachSoft: '#E5F0FC',
  peachTint: '#EFF6FE',
  ringTrackFocus: '#D3E1F2',
  trackBg: '#E4EFFB',
  trackBorder: '#CBE0F5',
  successGrad: ['#E6F1FC', '#F3F7FD', '#EAF6EC'],
};

const BLUEBERRY_NIGHT: ThemePalette = {
  ...WARM_OAT_NIGHT,
  cream: '#141B27',
  creamDeep: '#0F151F',
  creamCard: '#1F2A3B',
  creamMuted: '#273449',
  border: '#32425B',
  borderStrong: '#415573',
  lipNeutral: '#0C1119',
  ink: '#EEF4FC',
  inkSoft: '#B9CBE0',
  inkMuted: '#8399B5',
  peach: '#80B6F0',
  peachDark: '#4D84BF',
  peachSoft: '#1E334E',
  peachTint: '#1A2A40',
  ringFill: '#1B2534',
  ringTrackFocus: '#2F4058',
  trackBg: '#172236',
  trackBorder: '#2C3F5E',
  successGrad: ['#1A273D', '#141B27', '#192C27'],
};

// Apple-inspired Liquid Glass: luminous frosted clarity (Day) & smoked ice-obsidian (Night)
const LIQUID_GLASS_DAY: ThemePalette = {
  ...WARM_OAT_DAY,
  cream: '#EBF1F8',
  creamDeep: '#DFE8F2',
  creamCard: 'rgba(255, 255, 255, 0.84)',
  creamMuted: 'rgba(226, 234, 244, 0.78)',
  border: 'rgba(255, 255, 255, 0.92)',
  borderStrong: 'rgba(148, 163, 184, 0.34)',
  lipNeutral: 'rgba(148, 163, 184, 0.24)',
  ink: '#0F172A',
  inkSoft: '#334155',
  inkMuted: '#64748B',
  inkInverse: '#FFFFFF',
  peach: '#2F7CF6',
  peachDark: '#1E5CC7',
  peachSoft: 'rgba(47, 124, 246, 0.13)',
  peachTint: 'rgba(47, 124, 246, 0.08)',
  sage: '#34C759',
  sageDark: '#208A3C',
  sageSoft: 'rgba(52, 199, 89, 0.14)',
  sky: '#0EA5E9',
  skyDark: '#0369A1',
  skySoft: 'rgba(14, 165, 233, 0.14)',
  honey: '#F5B700',
  honeyDark: '#9A6D00',
  honeySoft: 'rgba(245, 183, 0, 0.16)',
  lavender: '#8B5CF6',
  lavenderDark: '#6D28D9',
  lavenderSoft: 'rgba(139, 92, 246, 0.14)',
  blush: '#F43F5E',
  blushDark: '#BE123C',
  blushSoft: 'rgba(244, 63, 94, 0.12)',
  success: '#34C759',
  warning: '#F59E0B',
  danger: '#EF4444',
  dangerDark: '#B91C1C',
  dangerSoft: 'rgba(239, 68, 68, 0.12)',
  skyTop: '#DBEAFE',
  skyMid: '#EFF6FF',
  skyBottom: '#F8FAFC',
  hillFar: '#CBE2F5',
  hillMid: '#B7D5EE',
  hillNear: '#A4C8E8',
  pond: '#7DD3FC',
  pondLight: '#BAE6FD',
  fence: '#CBD5E1',
  fenceDark: '#94A3B8',
  path: '#E2E8F0',
  trackBg: 'rgba(255, 255, 255, 0.65)',
  trackBorder: 'rgba(255, 255, 255, 0.9)',
  ringFill: 'rgba(255, 255, 255, 0.92)',
  ringTrackFocus: 'rgba(148, 163, 184, 0.28)',
  ringTrackBreak: 'rgba(52, 199, 89, 0.24)',
  successGrad: ['#E0EEFC', '#F0F6FC', '#E6F9EE'],
  shadowColor: '#334155',
  cloudColor: '#FFFFFF',
  starOpacity: 0,
};

const LIQUID_GLASS_NIGHT: ThemePalette = {
  ...WARM_OAT_NIGHT,
  cream: '#0A101B',
  creamDeep: '#070B14',
  creamCard: 'rgba(28, 39, 58, 0.78)',
  creamMuted: 'rgba(38, 52, 76, 0.76)',
  border: 'rgba(148, 163, 184, 0.28)',
  borderStrong: 'rgba(148, 163, 184, 0.44)',
  lipNeutral: 'rgba(2, 6, 23, 0.65)',
  ink: '#F1F5F9',
  inkSoft: '#CBD5E1',
  inkMuted: '#8FA3BC',
  inkInverse: '#FFFFFF',
  peach: '#60A5FA',
  peachDark: '#3B82F6',
  peachSoft: 'rgba(96, 165, 250, 0.18)',
  peachTint: 'rgba(96, 165, 250, 0.11)',
  sage: '#4ADE80',
  sageDark: '#22C55E',
  sageSoft: 'rgba(74, 222, 128, 0.16)',
  sky: '#38BDF8',
  skyDark: '#0284C7',
  skySoft: 'rgba(56, 189, 248, 0.16)',
  honey: '#FACC15',
  honeyDark: '#CA8A04',
  honeySoft: 'rgba(250, 204, 21, 0.16)',
  lavender: '#A78BFA',
  lavenderDark: '#7C3AED',
  lavenderSoft: 'rgba(167, 139, 250, 0.18)',
  blush: '#FB7185',
  blushDark: '#E11D48',
  blushSoft: 'rgba(251, 113, 133, 0.16)',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerDark: '#DC2626',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  skyTop: '#0B1325',
  skyMid: '#111E38',
  skyBottom: '#1C2E4F',
  hillFar: '#1A2D45',
  hillMid: '#15263B',
  hillNear: '#101F31',
  pond: '#0E7490',
  pondLight: '#38BDF8',
  fence: '#475569',
  fenceDark: '#334155',
  path: '#334155',
  trackBg: 'rgba(28, 39, 58, 0.72)',
  trackBorder: 'rgba(148, 163, 184, 0.3)',
  ringFill: 'rgba(22, 32, 49, 0.88)',
  ringTrackFocus: 'rgba(148, 163, 184, 0.24)',
  ringTrackBreak: 'rgba(74, 222, 128, 0.22)',
  successGrad: ['#0F1E3A', '#0A101B', '#0D2426'],
  shadowColor: '#000000',
  cloudColor: '#334155',
  starOpacity: 1,
};

export const THEME_CATALOG: readonly ThemeDefinition[] = [
  {
    id: 'warm-oat',
    name: 'Warm Oat',
    subtitle: 'Original cozy cream & peach',
    swatchPrimary: '#FF8A5B',
    swatchBg: '#FFF8F0',
    swatchDarkBg: '#1F1815',
    day: WARM_OAT_DAY,
    night: WARM_OAT_NIGHT,
  },
  {
    id: 'glass',
    name: 'Liquid Glass',
    subtitle: 'Apple-inspired frosted light & clarity',
    swatchPrimary: '#2F7CF6',
    swatchBg: '#EBF1F8',
    swatchDarkBg: '#0A101B',
    day: LIQUID_GLASS_DAY,
    night: LIQUID_GLASS_NIGHT,
  },
  {
    id: 'matcha',
    name: 'Matcha',
    subtitle: 'Calm tea garden & sage leaf',
    swatchPrimary: '#65B47B',
    swatchBg: '#F3F8F1',
    swatchDarkBg: '#151E18',
    day: MATCHA_DAY,
    night: MATCHA_NIGHT,
  },
  {
    id: 'sakura',
    name: 'Sakura',
    subtitle: 'Blush milk & spring petals',
    swatchPrimary: '#EB839E',
    swatchBg: '#FFF4F6',
    swatchDarkBg: '#21171D',
    day: SAKURA_DAY,
    night: SAKURA_NIGHT,
  },
  {
    id: 'blueberry',
    name: 'Blueberry',
    subtitle: 'Soft sky cloud & dusk indigo',
    swatchPrimary: '#6CA5E3',
    swatchBg: '#F3F7FD',
    swatchDarkBg: '#141B27',
    day: BLUEBERRY_DAY,
    night: BLUEBERRY_NIGHT,
  },
];

export const THEME_MAP: Record<ThemeId, ThemeDefinition> = THEME_CATALOG.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<ThemeId, ThemeDefinition>,
);

export function resolvePalette(themeId: ThemeId, mode: AppearanceMode): ThemePalette {
  const def = THEME_MAP[themeId] ?? THEME_MAP['warm-oat'];
  return mode === 'night' ? def.night : def.day;
}
