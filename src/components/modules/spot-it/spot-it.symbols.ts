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
  { group: 'animals', icon: Cat, id: 'cat', nameKey: 'play.spotIt.symbols.cat' },
  { group: 'animals', icon: Dog, id: 'dog', nameKey: 'play.spotIt.symbols.dog' },
  { group: 'animals', icon: Fish, id: 'fish', nameKey: 'play.spotIt.symbols.fish' },
  { group: 'animals', icon: Bird, id: 'bird', nameKey: 'play.spotIt.symbols.bird' },
  { group: 'animals', icon: Bug, id: 'bug', nameKey: 'play.spotIt.symbols.bug' },
  { group: 'animals', icon: Turtle, id: 'turtle', nameKey: 'play.spotIt.symbols.turtle' },
  { group: 'animals', icon: Rabbit, id: 'rabbit', nameKey: 'play.spotIt.symbols.rabbit' },
  { group: 'animals', icon: Squirrel, id: 'squirrel', nameKey: 'play.spotIt.symbols.squirrel' },
  { group: 'animals', icon: Snail, id: 'snail', nameKey: 'play.spotIt.symbols.snail' },
  { group: 'animals', icon: Panda, id: 'panda', nameKey: 'play.spotIt.symbols.panda' },
  { group: 'sky', icon: Star, id: 'star', nameKey: 'play.spotIt.symbols.star' },
  { group: 'sky', icon: Sun, id: 'sun', nameKey: 'play.spotIt.symbols.sun' },
  { group: 'sky', icon: Moon, id: 'moon', nameKey: 'play.spotIt.symbols.moon' },
  { group: 'sky', icon: Cloud, id: 'cloud', nameKey: 'play.spotIt.symbols.cloud' },
  { group: 'sky', icon: Snowflake, id: 'snowflake', nameKey: 'play.spotIt.symbols.snowflake' },
  { group: 'sky', icon: Flower, id: 'flower', nameKey: 'play.spotIt.symbols.flower' },
  { group: 'sky', icon: TreePine, id: 'tree', nameKey: 'play.spotIt.symbols.tree' },
  { group: 'sky', icon: Leaf, id: 'leaf', nameKey: 'play.spotIt.symbols.leaf' },
  { group: 'sky', icon: Droplet, id: 'droplet', nameKey: 'play.spotIt.symbols.droplet' },
  { group: 'food', icon: Apple, id: 'apple', nameKey: 'play.spotIt.symbols.apple' },
  { group: 'food', icon: Banana, id: 'banana', nameKey: 'play.spotIt.symbols.banana' },
  { group: 'food', icon: Cherry, id: 'cherry', nameKey: 'play.spotIt.symbols.cherry' },
  { group: 'food', icon: Carrot, id: 'carrot', nameKey: 'play.spotIt.symbols.carrot' },
  { group: 'food', icon: Pizza, id: 'pizza', nameKey: 'play.spotIt.symbols.pizza' },
  { group: 'food', icon: Cake, id: 'cake', nameKey: 'play.spotIt.symbols.cake' },
  { group: 'food', icon: IceCream, id: 'iceCream', nameKey: 'play.spotIt.symbols.iceCream' },
  { group: 'food', icon: Coffee, id: 'coffee', nameKey: 'play.spotIt.symbols.coffee' },
  { group: 'food', icon: Egg, id: 'egg', nameKey: 'play.spotIt.symbols.egg' },
  { group: 'food', icon: Grape, id: 'grape', nameKey: 'play.spotIt.symbols.grape' },
  { group: 'vehicles', icon: Car, id: 'car', nameKey: 'play.spotIt.symbols.car' },
  { group: 'vehicles', icon: Bus, id: 'bus', nameKey: 'play.spotIt.symbols.bus' },
  { group: 'vehicles', icon: Plane, id: 'plane', nameKey: 'play.spotIt.symbols.plane' },
  { group: 'vehicles', icon: Bike, id: 'bike', nameKey: 'play.spotIt.symbols.bike' },
  { group: 'vehicles', icon: Ship, id: 'ship', nameKey: 'play.spotIt.symbols.ship' },
  { group: 'vehicles', icon: Train, id: 'train', nameKey: 'play.spotIt.symbols.train' },
  { group: 'vehicles', icon: Rocket, id: 'rocket', nameKey: 'play.spotIt.symbols.rocket' },
  { group: 'vehicles', icon: Sailboat, id: 'sailboat', nameKey: 'play.spotIt.symbols.sailboat' },
  { group: 'objects', icon: Anchor, id: 'anchor', nameKey: 'play.spotIt.symbols.anchor' },
  { group: 'objects', icon: Bell, id: 'bell', nameKey: 'play.spotIt.symbols.bell' },
  { group: 'objects', icon: Key, id: 'key', nameKey: 'play.spotIt.symbols.key' },
  { group: 'objects', icon: Gift, id: 'gift', nameKey: 'play.spotIt.symbols.gift' },
  { group: 'objects', icon: Umbrella, id: 'umbrella', nameKey: 'play.spotIt.symbols.umbrella' },
  { group: 'objects', icon: Glasses, id: 'glasses', nameKey: 'play.spotIt.symbols.glasses' },
  { group: 'objects', icon: Hammer, id: 'hammer', nameKey: 'play.spotIt.symbols.hammer' },
  { group: 'objects', icon: Lightbulb, id: 'lightbulb', nameKey: 'play.spotIt.symbols.lightbulb' },
  { group: 'objects', icon: Music, id: 'music', nameKey: 'play.spotIt.symbols.music' },
  { group: 'objects', icon: Crown, id: 'crown', nameKey: 'play.spotIt.symbols.crown' },
  { group: 'objects', icon: Flag, id: 'flag', nameKey: 'play.spotIt.symbols.flag' },
  { group: 'objects', icon: Scissors, id: 'scissors', nameKey: 'play.spotIt.symbols.scissors' },
  { group: 'shapes', icon: Heart, id: 'heart', nameKey: 'play.spotIt.symbols.heart' },
  { group: 'shapes', icon: Diamond, id: 'diamond', nameKey: 'play.spotIt.symbols.diamond' },
  { group: 'shapes', icon: Hexagon, id: 'hexagon', nameKey: 'play.spotIt.symbols.hexagon' },
  { group: 'shapes', icon: Triangle, id: 'triangle', nameKey: 'play.spotIt.symbols.triangle' },
  { group: 'shapes', icon: Circle, id: 'circle', nameKey: 'play.spotIt.symbols.circle' },
  { group: 'shapes', icon: Square, id: 'square', nameKey: 'play.spotIt.symbols.square' },
  { group: 'shapes', icon: Pentagon, id: 'pentagon', nameKey: 'play.spotIt.symbols.pentagon' },
  { group: 'shapes', icon: Octagon, id: 'octagon', nameKey: 'play.spotIt.symbols.octagon' },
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
