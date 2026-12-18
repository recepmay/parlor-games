import { pick } from '@/libraries/utilities/random';

export type Age = 'old' | 'young';
export type Bottom = 'bikini' | 'shorts' | 'skirt' | 'trousers' | 'underwear';
export type FacialHair = 'beard' | 'moustache' | 'none';
export type Gender = 'man' | 'woman';
export type Glasses = 'none' | 'round' | 'square' | 'sunglasses';
export type Hairstyle =
  | 'afro'
  | 'bald'
  | 'bob'
  | 'bun'
  | 'curly'
  | 'long'
  | 'mohawk'
  | 'pigtails'
  | 'ponytail'
  | 'short'
  | 'spiky';
export type Headwear = 'cap' | 'headband' | 'none';
/** Everything that makes one figure look different from the next. Colours are CSS colour strings. */
export interface Look {
  accentColor: string;
  age: Age;
  bottom: Bottom;
  bottomColor: string;
  facialHair: FacialHair;
  gender: Gender;
  glasses: Glasses;
  hairColor: string;
  hairstyle: Hairstyle;
  headwear: Headwear;
  neckwear: Neckwear;
  shoeColor: string;
  skinTone: string;
  top: Top;
  topColor: string;
}
export type Neckwear = 'bowTie' | 'none' | 'scarf';

export type Top = 'bikini' | 'longSleeve' | 'none' | 'tank' | 'tshirt';

/** Every colour reads well against the dark game card and against the other colours. */
export const SKIN_TONES = ['#f6d3b3', '#f0c08f', '#d9a066', '#b9794a', '#8d5a3a'] as const;
export const YOUNG_HAIR_COLORS = [
  '#4a2f20',
  '#6b4226',
  '#c9923f',
  '#b5532e',
  '#5a5366',
  '#3d3548',
  '#efe2b5',
  '#e65f8a',
  '#5aa0f0',
  '#9b6af0',
  '#2fbf8f',
] as const;
export const OLD_HAIR_COLORS = ['#d9d6e0', '#b9b4c6', '#e8e4ee'] as const;
export const CLOTHING_COLORS = [
  '#2fbf8f',
  '#e5534b',
  '#f0b43c',
  '#4f8cff',
  '#a06bf0',
  '#f27fa5',
  '#3fb8c9',
  '#f4f1ea',
] as const;
export const BOTTOM_COLORS = ['#3f5f95', '#6b7a8f', '#c9a46b', '#7c5ac7', '#2f8f83'] as const;
export const SHOE_COLORS = ['#f5f3ff', '#e5534b', '#f0b43c', '#4f8cff'] as const;

const MAN_HAIRSTYLES: readonly Hairstyle[] = [
  'afro',
  'bald',
  'curly',
  'mohawk',
  'ponytail',
  'short',
  'short',
  'spiky',
];
const WOMAN_HAIRSTYLES: readonly Hairstyle[] = [
  'afro',
  'bob',
  'bun',
  'curly',
  'long',
  'long',
  'pigtails',
  'ponytail',
  'short',
  'spiky',
];
const OLD_MAN_HAIRSTYLES: readonly Hairstyle[] = ['bald', 'bald', 'short'];
const OLD_WOMAN_HAIRSTYLES: readonly Hairstyle[] = ['bob', 'bun', 'short'];

const YOUNG_GLASSES: readonly Glasses[] = ['none', 'none', 'none', 'round', 'square', 'sunglasses'];
const OLD_GLASSES: readonly Glasses[] = ['none', 'round', 'round', 'square'];

const MAN_TOPS: readonly Top[] = ['tshirt', 'tshirt', 'longSleeve', 'tank', 'none'];
const WOMAN_TOPS: readonly Top[] = ['tshirt', 'tshirt', 'longSleeve', 'tank'];
const MAN_BOTTOMS: readonly Bottom[] = ['trousers', 'trousers', 'shorts'];
const WOMAN_BOTTOMS: readonly Bottom[] = ['trousers', 'shorts', 'skirt', 'skirt'];

/** Share of figures that are in swimwear (women) or only their underwear (men). */
const MINIMAL_CLOTHING_CHANCE = 0.2;

const HEADWEARS: readonly Headwear[] = ['none', 'none', 'none', 'cap', 'headband'];
const NECKWEARS: readonly Neckwear[] = ['none', 'none', 'scarf', 'bowTie'];
const MAN_FACIAL_HAIR: readonly FacialHair[] = ['none', 'none', 'moustache', 'beard'];

/** A random figure: any mix of man or woman, young or old, with or without hair, glasses and clothes. */
export function createLook(): Look {
  const gender: Gender = pick(['man', 'woman']);
  const age: Age = pick(['old', 'young', 'young']);
  const isOld = age === 'old';

  const hairstyles =
    gender === 'man'
      ? isOld
        ? OLD_MAN_HAIRSTYLES
        : MAN_HAIRSTYLES
      : isOld
        ? OLD_WOMAN_HAIRSTYLES
        : WOMAN_HAIRSTYLES;

  return {
    ...pickOutfit(gender),
    accentColor: pick(CLOTHING_COLORS),
    age,
    bottomColor: pick(BOTTOM_COLORS),
    facialHair: gender === 'man' ? pick(MAN_FACIAL_HAIR) : 'none',
    gender,
    glasses: pick(isOld ? OLD_GLASSES : YOUNG_GLASSES),
    hairColor: pick(isOld ? OLD_HAIR_COLORS : YOUNG_HAIR_COLORS),
    hairstyle: pick(hairstyles),
    headwear: pick(HEADWEARS),
    neckwear: pick(NECKWEARS),
    shoeColor: pick(SHOE_COLORS),
    skinTone: pick(SKIN_TONES),
    topColor: pick(CLOTHING_COLORS),
  };
}

/** The top and bottom that go together: women in a bikini, men in only underwear, or a full outfit. */
function pickOutfit(gender: Gender): Pick<Look, 'bottom' | 'top'> {
  const isMinimal = Math.random() < MINIMAL_CLOTHING_CHANCE;
  if (gender === 'woman') {
    return isMinimal
      ? { bottom: 'bikini', top: 'bikini' }
      : { bottom: pick(WOMAN_BOTTOMS), top: pick(WOMAN_TOPS) };
  }
  return isMinimal
    ? { bottom: 'underwear', top: 'none' }
    : { bottom: pick(MAN_BOTTOMS), top: pick(MAN_TOPS) };
}
