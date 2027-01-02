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

// Frosted Glassmorphism: translucent glass panels over calm aurora mesh & micro-frost grain
const GLASS_DAY: ThemePalette = {
  ...WARM_OAT_DAY,
  cream: '#DCE8F4',
  creamDeep: 'rgba(255, 255, 255, 0.28)',
  creamCard: 'rgba(255, 255, 255, 0.44)',
  creamMuted: 'rgba(255, 255, 255, 0.30)',
  border: 'rgba(255, 255, 255, 0.72)',
  borderStrong: 'rgba(255, 255, 255, 0.90)',
  lipNeutral: 'rgba(15, 23, 42, 0.08)',
  ink: '#0F172A',
  inkSoft: '#334155',
  inkMuted: '#475569',
  inkInverse: '#FFFFFF',
  peach: '#2563EB',
  peachDark: '#1D4ED8',
  peachSoft: 'rgba(37, 99, 235, 0.14)',
  peachTint: 'rgba(56, 189, 248, 0.12)',
  sage: '#059669',
  sageDark: '#047857',
  sageSoft: 'rgba(16, 185, 129, 0.16)',
  sky: '#0284C7',
  skyDark: '#0369A1',
  skySoft: 'rgba(14, 165, 233, 0.16)',
  honey: '#D97706',
  honeyDark: '#B45309',
  honeySoft: 'rgba(245, 158, 11, 0.18)',
  lavender: '#7C3AED',
  lavenderDark: '#6D28D9',
  lavenderSoft: 'rgba(124, 58, 237, 0.14)',
  blush: '#E11D48',
  blushDark: '#BE123C',
  blushSoft: 'rgba(225, 29, 72, 0.14)',
  success: '#059669',
  warning: '#D97706',
  danger: '#E11D48',
  dangerDark: '#BE123C',
  dangerSoft: 'rgba(225, 29, 72, 0.14)',
  skyTop: '#CBE7F8',
  skyMid: '#DCE9FA',
  skyBottom: '#E9F2FC',
  hillFar: '#B8DCE0',
  hillMid: '#99CAD6',
  hillNear: '#7CB8CC',
  pond: '#38BDF8',
  pondLight: '#BAE6FD',
  fence: '#DCE9F2',
  fenceDark: '#AFC7DA',
  path: '#EEF5FB',
  trackBg: 'rgba(255, 255, 255, 0.42)',
  trackBorder: 'rgba(255, 255, 255, 0.84)',
  ringFill: 'rgba(255, 255, 255, 0.56)',
  ringTrackFocus: 'rgba(37, 99, 235, 0.16)',
  ringTrackBreak: 'rgba(16, 185, 129, 0.20)',
  successGrad: ['#D8ECFA', '#E5EEF9', '#D6F3EC'],
  shadowColor: '#1E3A5F',
  cloudColor: 'rgba(255, 255, 255, 0.86)',
  starOpacity: 0,
};

const GLASS_NIGHT: ThemePalette = {
  ...WARM_OAT_NIGHT,
  cream: '#070B14',
  creamDeep: 'rgba(15, 23, 42, 0.42)',
  creamCard: 'rgba(15, 23, 42, 0.50)',
  creamMuted: 'rgba(30, 41, 59, 0.46)',
  border: 'rgba(255, 255, 255, 0.14)',
  borderStrong: 'rgba(255, 255, 255, 0.24)',
  lipNeutral: 'rgba(0, 0, 0, 0.50)',
  ink: '#F8FAFC',
  inkSoft: '#CBD5E1',
  inkMuted: '#94A3B8',
  inkInverse: '#0B1120',
  peach: '#38BDF8',
  peachDark: '#0284C7',
  peachSoft: 'rgba(56, 189, 248, 0.20)',
  peachTint: 'rgba(99, 102, 241, 0.16)',
  sage: '#2DD4BF',
  sageDark: '#0D9488',
  sageSoft: 'rgba(45, 212, 191, 0.18)',
  sky: '#60A5FA',
  skyDark: '#2563EB',
  skySoft: 'rgba(96, 165, 250, 0.20)',
  honey: '#FBBF24',
  honeyDark: '#D97706',
  honeySoft: 'rgba(251, 191, 36, 0.18)',
  lavender: '#A78BFA',
  lavenderDark: '#7C3AED',
  lavenderSoft: 'rgba(167, 139, 250, 0.20)',
  blush: '#FB7185',
  blushDark: '#E11D48',
  blushSoft: 'rgba(251, 113, 133, 0.20)',
  success: '#2DD4BF',
  warning: '#FBBF24',
  danger: '#FB7185',
  dangerDark: '#E11D48',
  dangerSoft: 'rgba(251, 113, 133, 0.22)',
  skyTop: '#070E1F',
  skyMid: '#0F1B33',
  skyBottom: '#13273E',
  hillFar: '#162F42',
  hillMid: '#122638',
  hillNear: '#0D1D2C',
  pond: '#0EA5E9',
  pondLight: '#7DD3FC',
  fence: '#33485E',
  fenceDark: '#1F3042',
  path: '#223347',
  trackBg: 'rgba(15, 23, 42, 0.52)',
  trackBorder: 'rgba(255, 255, 255, 0.16)',
  ringFill: 'rgba(15, 23, 42, 0.62)',
  ringTrackFocus: 'rgba(255, 255, 255, 0.14)',
  ringTrackBreak: 'rgba(45, 212, 191, 0.20)',
  successGrad: ['#0A1526', '#070B14', '#0B1F24'],
  shadowColor: '#000000',
  cloudColor: '#2B3E58',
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
    name: 'Glass',
    subtitle: 'Frosted glassmorphism & aurora glow',
    swatchPrimary: '#2563EB',
    swatchBg: '#DCE8F4',
    swatchDarkBg: '#070B14',
    day: GLASS_DAY,
    night: GLASS_NIGHT,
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
