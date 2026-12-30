export const colors = {
  // Warm Oat Cream Backgrounds
  cream: '#FFF8F0',
  creamDeep: '#FBF0E2',
  creamCard: '#FFFFFF',
  creamMuted: '#F5E9DA',

  // Borders & Tactile Lips
  border: '#EFE2D1',
  borderStrong: '#E2CEB6',
  lipNeutral: '#E5D3BD',

  // Cocoa Espresso Typography Ink
  ink: '#3A2B24',
  inkSoft: '#6D584B',
  inkMuted: '#9A8476',
  inkInverse: '#FFFFFF',

  // Peach Tangerine Primary
  peach: '#FF8A5B',
  peachDark: '#DD6839',
  peachSoft: '#FDECE3',
  peachTint: '#FFF4EE',

  // Sage Mint (Garden & Success)
  sage: '#7CC491',
  sageDark: '#519665',
  sageSoft: '#EAF6EC',

  // Sky Periwinkle (Fish & Calm)
  sky: '#6EAEE0',
  skyDark: '#4782B3',
  skySoft: '#EAF4FC',

  // Honey Butter (Streaks & Stars)
  honey: '#F8C957',
  honeyDark: '#CF9A20',
  honeySoft: '#FFF6DE',

  // Lavender (Collection & Cozy Magic)
  lavender: '#B39DE0',
  lavenderDark: '#826CB8',
  lavenderSoft: '#F2EEFB',

  // Blush Pink (Affection & Accessories)
  blush: '#F499AA',
  blushDark: '#C96679',
  blushSoft: '#FDEEEF',

  // Feedback
  success: '#62B379',
  warning: '#EFA93A',
  danger: '#E37368',
  dangerDark: '#BE4E43',
  dangerSoft: '#FDECEB',

  // Garden Scene Palette
  skyTop: '#CFE9FA',
  skyBottom: '#FFF6EA',
  hillFar: '#CBE8C8',
  hillMid: '#AEDAA9',
  hillNear: '#94CC90',
  pond: '#9AD0EE',
  pondLight: '#C5E7F8',
  fence: '#DFC5A6',
  fenceDark: '#C2A27E',
  path: '#F2E1C8',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const fonts = {
  regular: 'Nunito_500Medium',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const elevation = {
  soft: {
    shadowColor: '#8B684C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  card: {
    shadowColor: '#8B684C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
} as const;
