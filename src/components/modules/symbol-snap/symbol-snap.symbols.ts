import type { LucideIcon } from 'lucide-react';

import {
  Anchor,
  Apple,
  Banana,
  Bell,
  Bike,
  Bird,
  Bug,
  Bus,
  Cake,
  Car,
  Carrot,
  Cat,
  Cherry,
  Circle,
  Cloud,
  Coffee,
  Crown,
  Diamond,
  Dog,
  Droplet,
  Egg,
  Fish,
  Flag,
  Flower,
  Gift,
  Glasses,
  Grape,
  Hammer,
  Heart,
  Hexagon,
  IceCream,
  Key,
  Leaf,
  Lightbulb,
  Moon,
  Music,
  Octagon,
  Panda,
  Pentagon,
  Pizza,
  Plane,
  Rabbit,
  Rocket,
  Sailboat,
  Scissors,
  Ship,
  Snail,
  Snowflake,
  Square,
  Squirrel,
  Star,
  Sun,
  Train,
  TreePine,
  Triangle,
  Turtle,
  Umbrella,
} from 'lucide-react';

import type { TranslationKey } from '@/types/i18n';
export interface SymbolDefinition {
  group: SymbolGroup;
  icon: LucideIcon;
  id: string;
  /** Where the spoken name of the symbol is kept. */
  nameKey: TranslationKey;
}

export type SymbolGroup = 'animals' | 'food' | 'objects' | 'shapes' | 'sky' | 'vehicles';

/**
 * The 57 pictures a deck of the largest size needs, all drawn in the same line style from one icon
 * library. Smaller decks use the first of them.
 */
export const SYMBOLS: readonly SymbolDefinition[] = [
  { group: 'animals', icon: Cat, id: 'cat', nameKey: 'play.symbolSnap.symbols.cat' },
  { group: 'animals', icon: Dog, id: 'dog', nameKey: 'play.symbolSnap.symbols.dog' },
  { group: 'animals', icon: Fish, id: 'fish', nameKey: 'play.symbolSnap.symbols.fish' },
  { group: 'animals', icon: Bird, id: 'bird', nameKey: 'play.symbolSnap.symbols.bird' },
  { group: 'animals', icon: Bug, id: 'bug', nameKey: 'play.symbolSnap.symbols.bug' },
  { group: 'animals', icon: Turtle, id: 'turtle', nameKey: 'play.symbolSnap.symbols.turtle' },
  { group: 'animals', icon: Rabbit, id: 'rabbit', nameKey: 'play.symbolSnap.symbols.rabbit' },
  { group: 'animals', icon: Squirrel, id: 'squirrel', nameKey: 'play.symbolSnap.symbols.squirrel' },
  { group: 'animals', icon: Snail, id: 'snail', nameKey: 'play.symbolSnap.symbols.snail' },
  { group: 'animals', icon: Panda, id: 'panda', nameKey: 'play.symbolSnap.symbols.panda' },
  { group: 'sky', icon: Star, id: 'star', nameKey: 'play.symbolSnap.symbols.star' },
  { group: 'sky', icon: Sun, id: 'sun', nameKey: 'play.symbolSnap.symbols.sun' },
  { group: 'sky', icon: Moon, id: 'moon', nameKey: 'play.symbolSnap.symbols.moon' },
  { group: 'sky', icon: Cloud, id: 'cloud', nameKey: 'play.symbolSnap.symbols.cloud' },
  { group: 'sky', icon: Snowflake, id: 'snowflake', nameKey: 'play.symbolSnap.symbols.snowflake' },
  { group: 'sky', icon: Flower, id: 'flower', nameKey: 'play.symbolSnap.symbols.flower' },
  { group: 'sky', icon: TreePine, id: 'tree', nameKey: 'play.symbolSnap.symbols.tree' },
  { group: 'sky', icon: Leaf, id: 'leaf', nameKey: 'play.symbolSnap.symbols.leaf' },
  { group: 'sky', icon: Droplet, id: 'droplet', nameKey: 'play.symbolSnap.symbols.droplet' },
  { group: 'food', icon: Apple, id: 'apple', nameKey: 'play.symbolSnap.symbols.apple' },
  { group: 'food', icon: Banana, id: 'banana', nameKey: 'play.symbolSnap.symbols.banana' },
  { group: 'food', icon: Cherry, id: 'cherry', nameKey: 'play.symbolSnap.symbols.cherry' },
  { group: 'food', icon: Carrot, id: 'carrot', nameKey: 'play.symbolSnap.symbols.carrot' },
  { group: 'food', icon: Pizza, id: 'pizza', nameKey: 'play.symbolSnap.symbols.pizza' },
  { group: 'food', icon: Cake, id: 'cake', nameKey: 'play.symbolSnap.symbols.cake' },
  { group: 'food', icon: IceCream, id: 'iceCream', nameKey: 'play.symbolSnap.symbols.iceCream' },
  { group: 'food', icon: Coffee, id: 'coffee', nameKey: 'play.symbolSnap.symbols.coffee' },
  { group: 'food', icon: Egg, id: 'egg', nameKey: 'play.symbolSnap.symbols.egg' },
  { group: 'food', icon: Grape, id: 'grape', nameKey: 'play.symbolSnap.symbols.grape' },
  { group: 'vehicles', icon: Car, id: 'car', nameKey: 'play.symbolSnap.symbols.car' },
  { group: 'vehicles', icon: Bus, id: 'bus', nameKey: 'play.symbolSnap.symbols.bus' },
  { group: 'vehicles', icon: Plane, id: 'plane', nameKey: 'play.symbolSnap.symbols.plane' },
  { group: 'vehicles', icon: Bike, id: 'bike', nameKey: 'play.symbolSnap.symbols.bike' },
  { group: 'vehicles', icon: Ship, id: 'ship', nameKey: 'play.symbolSnap.symbols.ship' },
  { group: 'vehicles', icon: Train, id: 'train', nameKey: 'play.symbolSnap.symbols.train' },
  { group: 'vehicles', icon: Rocket, id: 'rocket', nameKey: 'play.symbolSnap.symbols.rocket' },
  {
    group: 'vehicles',
    icon: Sailboat,
    id: 'sailboat',
    nameKey: 'play.symbolSnap.symbols.sailboat',
  },
  { group: 'objects', icon: Anchor, id: 'anchor', nameKey: 'play.symbolSnap.symbols.anchor' },
  { group: 'objects', icon: Bell, id: 'bell', nameKey: 'play.symbolSnap.symbols.bell' },
  { group: 'objects', icon: Key, id: 'key', nameKey: 'play.symbolSnap.symbols.key' },
  { group: 'objects', icon: Gift, id: 'gift', nameKey: 'play.symbolSnap.symbols.gift' },
  { group: 'objects', icon: Umbrella, id: 'umbrella', nameKey: 'play.symbolSnap.symbols.umbrella' },
  { group: 'objects', icon: Glasses, id: 'glasses', nameKey: 'play.symbolSnap.symbols.glasses' },
  { group: 'objects', icon: Hammer, id: 'hammer', nameKey: 'play.symbolSnap.symbols.hammer' },
  {
    group: 'objects',
    icon: Lightbulb,
    id: 'lightbulb',
    nameKey: 'play.symbolSnap.symbols.lightbulb',
  },
  { group: 'objects', icon: Music, id: 'music', nameKey: 'play.symbolSnap.symbols.music' },
  { group: 'objects', icon: Crown, id: 'crown', nameKey: 'play.symbolSnap.symbols.crown' },
  { group: 'objects', icon: Flag, id: 'flag', nameKey: 'play.symbolSnap.symbols.flag' },
  { group: 'objects', icon: Scissors, id: 'scissors', nameKey: 'play.symbolSnap.symbols.scissors' },
  { group: 'shapes', icon: Heart, id: 'heart', nameKey: 'play.symbolSnap.symbols.heart' },
  { group: 'shapes', icon: Diamond, id: 'diamond', nameKey: 'play.symbolSnap.symbols.diamond' },
  { group: 'shapes', icon: Hexagon, id: 'hexagon', nameKey: 'play.symbolSnap.symbols.hexagon' },
  { group: 'shapes', icon: Triangle, id: 'triangle', nameKey: 'play.symbolSnap.symbols.triangle' },
  { group: 'shapes', icon: Circle, id: 'circle', nameKey: 'play.symbolSnap.symbols.circle' },
  { group: 'shapes', icon: Square, id: 'square', nameKey: 'play.symbolSnap.symbols.square' },
  { group: 'shapes', icon: Pentagon, id: 'pentagon', nameKey: 'play.symbolSnap.symbols.pentagon' },
  { group: 'shapes', icon: Octagon, id: 'octagon', nameKey: 'play.symbolSnap.symbols.octagon' },
];

/**
 * The symbols in the order decks use them: one from each group in turn, so that even the smallest
 * deck shows animals, food, vehicles, objects, shapes and sky together.
 */
export const DECK_SYMBOLS: readonly SymbolDefinition[] = (() => {
  const groups = [...new Set(SYMBOLS.map((symbol) => symbol.group))];
  const queues = groups.map((group) => SYMBOLS.filter((symbol) => symbol.group === group));
  const ordered: SymbolDefinition[] = [];

  for (let round = 0; ordered.length < SYMBOLS.length; round++) {
    for (const queue of queues) {
      const symbol = queue[round];
      if (symbol) ordered.push(symbol);
    }
  }

  return ordered;
})();

/** How many different colours symbols are drawn in. */
export const SYMBOL_COLOURS = 10;

/** The symbol drawn for a symbol number of a deck. */
export const symbolFor = (symbol: number): SymbolDefinition =>
  DECK_SYMBOLS[symbol % DECK_SYMBOLS.length] as SymbolDefinition;
