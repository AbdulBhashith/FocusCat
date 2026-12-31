import type { CatBreed, CatId, CollarColor, ShopItem, ShopItemId, TimerPreset } from './types';

export const CAT_CATALOG: readonly CatBreed[] = [
  {
    id: 'mochi',
    name: 'Mochi',
    breedLabel: 'Cream Calico',
    personality: 'Warm & encouraging',
    favoriteThing: 'Warm tea mugs & sunlit desks',
    unlockCost: 0,
    baseColor: '#F7EFE3',
    shadeColor: '#E8DACA',
    patchColor: '#EA9F72',
    bellyColor: '#FFFBF5',
    earInnerColor: '#F6B8C1',
    noseColor: '#E996A2',
    eyeColor: '#46352C',
    stripeColor: '#6D544A',
    accentBg: '#FDECE3',
    accentInk: '#C4623C',
    starter: true,
  },
  {
    id: 'yuzu',
    name: 'Yuzu',
    breedLabel: 'Ginger Tabby',
    personality: 'Sunny & cheerful',
    favoriteThing: 'Morning stretches & yarn chases',
    unlockCost: 30,
    baseColor: '#F7C186',
    shadeColor: '#E6A765',
    patchColor: '#E0864B',
    bellyColor: '#FFF2DF',
    earInnerColor: '#F5B5AC',
    noseColor: '#E08488',
    eyeColor: '#433329',
    stripeColor: '#C86D36',
    accentBg: '#FFF3DC',
    accentInk: '#BA7A22',
  },
  {
    id: 'miso',
    name: 'Miso',
    breedLabel: 'Tuxedo Shorthair',
    personality: 'Tidy & focused',
    favoriteThing: 'Crisp checklists & window rain',
    unlockCost: 60,
    baseColor: '#544A52',
    shadeColor: '#3E363C',
    patchColor: '#3E363C',
    bellyColor: '#FFF9F2',
    earInnerColor: '#F0AEBA',
    noseColor: '#F0A4B2',
    eyeColor: '#3B2E29',
    accentBg: '#EFEBEF',
    accentInk: '#544A52',
  },
  {
    id: 'taro',
    name: 'Taro',
    breedLabel: 'Lilac British',
    personality: 'Gentle & dreamy',
    favoriteThing: 'Soft cushions & lavender breeze',
    unlockCost: 90,
    baseColor: '#CBC0E6',
    shadeColor: '#B2A3D6',
    patchColor: '#A190CC',
    bellyColor: '#F6F2FC',
    earInnerColor: '#F1C1CE',
    noseColor: '#DA97AA',
    eyeColor: '#43354A',
    accentBg: '#F2EEFB',
    accentInk: '#6D58A1',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    breedLabel: 'Sage Meadow Cat',
    personality: 'Calm & botanical',
    favoriteThing: 'Bonsai leaves & slow breathing',
    unlockCost: 140,
    baseColor: '#B7DFC0',
    shadeColor: '#98CAA4',
    patchColor: '#7DB88B',
    bellyColor: '#F2FBF4',
    earInnerColor: '#F4C6BA',
    noseColor: '#E29E99',
    eyeColor: '#324A38',
    stripeColor: '#66A175',
    accentBg: '#E9F7EC',
    accentInk: '#448255',
  },
  {
    id: 'pudding',
    name: 'Pudding',
    breedLabel: 'Honey Ragdoll',
    personality: 'Plush & cozy',
    favoriteThing: 'Golden hour naps & fish treats',
    unlockCost: 200,
    baseColor: '#FFF0C9',
    shadeColor: '#ECD9AA',
    patchColor: '#CFA06A',
    bellyColor: '#FFFBF0',
    earInnerColor: '#F4BCC2',
    noseColor: '#E397A1',
    eyeColor: '#5697CC',
    accentBg: '#FFF6DE',
    accentInk: '#B5801C',
  },
];

export const CAT_MAP: Record<CatId, CatBreed> = CAT_CATALOG.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CatId, CatBreed>,
);

export const COLLAR_COLORS: readonly CollarColor[] = [
  { id: 'peach', label: 'Peach', hex: '#FF8A5B', bellHex: '#FFD166' },
  { id: 'sage', label: 'Sage', hex: '#6FB886', bellHex: '#FFF0B8' },
  { id: 'sky', label: 'Sky', hex: '#6EAEE0', bellHex: '#FFD166' },
  { id: 'blush', label: 'Blush', hex: '#E8889E', bellHex: '#FFE299' },
  { id: 'lavender', label: 'Lilac', hex: '#A18AD4', bellHex: '#FFD67A' },
  { id: 'honey', label: 'Honey', hex: '#E8B13E', bellHex: '#FFF5CC' },
];

export const COLLAR_MAP: Record<string, CollarColor> = COLLAR_COLORS.reduce(
  (acc, collar) => {
    acc[collar.id] = collar;
    return acc;
  },
  {} as Record<string, CollarColor>,
);

export const SHOP_CATALOG: readonly ShopItem[] = [
  // Accessories
  {
    id: 'acc-bowtie',
    name: 'Blush Bowtie',
    description: 'A velvety pastel bowtie for tidy study days.',
    category: 'accessory',
    price: 15,
    accentBg: '#FDEEEF',
    accentInk: '#C46478',
    slot: 'neck',
  },
  {
    id: 'acc-scarf',
    name: 'Matcha Scarf',
    description: 'Soft knit scarf that keeps purrs extra cozy.',
    category: 'accessory',
    price: 25,
    accentBg: '#EAF6EC',
    accentInk: '#4A895A',
    slot: 'neck',
  },
  {
    id: 'acc-glasses',
    name: 'Scholar Glasses',
    description: 'Round brass frames for deep reading sprints.',
    category: 'accessory',
    price: 35,
    accentBg: '#FFF6DE',
    accentInk: '#AE7A1F',
    slot: 'face',
  },
  {
    id: 'acc-crown',
    name: 'Daisy Crown',
    description: 'Fresh meadow daisies woven for garden royalty.',
    category: 'accessory',
    price: 45,
    accentBg: '#FFF3E4',
    accentInk: '#C87836',
    slot: 'head',
  },
  {
    id: 'acc-beanie',
    name: 'Berry Beanie',
    description: 'Squishy ribbed beanie with a tiny pom-pom.',
    category: 'accessory',
    price: 55,
    accentBg: '#FDECE3',
    accentInk: '#BF5E3C',
    slot: 'head',
  },
  {
    id: 'acc-chef',
    name: 'Pastry Chef Hat',
    description: 'Fluffy baker hat for whipping up bright ideas.',
    category: 'accessory',
    price: 75,
    accentBg: '#F3EFFB',
    accentInk: '#725CA8',
    slot: 'head',
  },

  // Toys
  {
    id: 'toy-yarn',
    name: 'Peach Yarn Ball',
    description: 'Soft tangled wool ready for playful garden bats.',
    category: 'toy',
    price: 20,
    accentBg: '#FDECE3',
    accentInk: '#C4623C',
    gardenSpot: { xPct: 24, yPct: 76, scale: 1, layer: 'front' },
  },
  {
    id: 'toy-mouse',
    name: 'Felt Mouse',
    description: 'Cute stitched buddy with a little twitching tail.',
    category: 'toy',
    price: 35,
    accentBg: '#EFEBEF',
    accentInk: '#645963',
    gardenSpot: { xPct: 72, yPct: 80, scale: 0.95, layer: 'front' },
  },
  {
    id: 'toy-tunnel',
    name: 'Pastel Tunnel',
    description: 'Cozy mint hideaway tube for curious paws.',
    category: 'toy',
    price: 55,
    accentBg: '#EAF6EC',
    accentInk: '#4A895A',
    gardenSpot: { xPct: 54, yPct: 68, scale: 1.05, layer: 'mid' },
  },

  // Garden decorations
  {
    id: 'dec-cushion',
    name: 'Cloud Cushion',
    description: 'Plush tufted pillow perfect for afternoon naps.',
    category: 'decor',
    price: 30,
    accentBg: '#EAF4FC',
    accentInk: '#4A7EB0',
    gardenSpot: { xPct: 36, yPct: 66, scale: 1, layer: 'mid' },
  },
  {
    id: 'dec-lantern',
    name: 'Paper Lantern',
    description: 'Warm glowing garden lamp by the wooden fence.',
    category: 'decor',
    price: 45,
    accentBg: '#FFF6DE',
    accentInk: '#B6821E',
    gardenSpot: { xPct: 82, yPct: 48, scale: 1, layer: 'back' },
  },
  {
    id: 'dec-cattree',
    name: 'Birch Cat Tree',
    description: 'Two-tier scratching post with a lookout perch.',
    category: 'decor',
    price: 80,
    accentBg: '#FFF2E6',
    accentInk: '#B66F3D',
    gardenSpot: { xPct: 16, yPct: 50, scale: 1.05, layer: 'back' },
  },
  {
    id: 'dec-bonsai',
    name: 'Sakura Bonsai',
    description: 'Blossoming pink tree shedding gentle spring petals.',
    category: 'decor',
    price: 110,
    accentBg: '#FDEEEF',
    accentInk: '#C46478',
    gardenSpot: { xPct: 66, yPct: 44, scale: 1.1, layer: 'back' },
  },
  {
    id: 'dec-fountain',
    name: 'Fish Fountain',
    description: 'Stone lily fountain that softly bubbles by the pond.',
    category: 'decor',
    price: 140,
    accentBg: '#EAF4FC',
    accentInk: '#467EB0',
    gardenSpot: { xPct: 84, yPct: 70, scale: 1, layer: 'mid' },
  },
];

export const SHOP_MAP: Record<ShopItemId, ShopItem> = SHOP_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ShopItemId, ShopItem>,
);

export const TIMER_PRESETS: readonly TimerPreset[] = [
  { id: 'focus-25', label: '25m', minutes: 25, mode: 'focus', fishHint: 25 },
  { id: 'focus-15', label: '15m', minutes: 15, mode: 'focus', fishHint: 15 },
  { id: 'focus-45', label: '45m', minutes: 45, mode: 'focus', fishHint: 48 },
  { id: 'break-5', label: '5m', minutes: 5, mode: 'break', fishHint: 2 },
  { id: 'sprint-1', label: '1m', minutes: 1, mode: 'focus', fishHint: 1 },
];

export const DEFAULT_PRESET = TIMER_PRESETS[0];
export const STARTER_FISH = 50;
export const STATE_VERSION = 1;
