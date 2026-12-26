import type { GameSlug } from '@/libraries/constants/games';

/**
 * A small board for each step of an example. A line is a row and every word in it a square:
 * `.` is an empty one, and otherwise a letter for its colour, see `EXAMPLE_TONES`. What stands in
 * the square comes after a colon, with `_` for a space, and `*` marks the square it is about.
 * What each step says is `games.<slug>.example` in `ui.json`, in the same order.
 */
export type ExampleBoard = readonly string[];

export interface ExampleSquare {
  isMarked: boolean;
  text: string;
  tone: ExampleTone;
}

export type ExampleTone = (typeof EXAMPLE_TONES)[keyof typeof EXAMPLE_TONES];

export const EXAMPLE_TONES = {
  '.': 'empty',
  b: 'blue',
  c: 'clue',
  d: 'darkDisc',
  g: 'green',
  i: 'ink',
  n: 'near',
  o: 'open',
  p: 'purple',
  w: 'whiteDisc',
  y: 'yellow',
} as const;

/** Games whose rules are easier to see than to read. */
export const RULE_EXAMPLES = {
  'all-lights-off': [
    ['. y .', 'y y* y', '. y .'],
    ['. . .', '. .* .', '. . .'],
  ],
  arrows: [
    ['. . .', 'b*:→ . y:↑'],
    ['. . .', 'b*:→ . .'],
  ],
  'color-flood': [
    ['b* b y', 'b y y', 'g y g'],
    ['y* y y', 'y y y', 'g y g'],
  ],
  'five-letters': [['b:P n:L n:A n:N i:T'], ['b:P b:A b:N b:E b:L']],
  kings: [
    ['b b y y', 'b y y y', 'g g p y', 'g p p p'],
    ['b b:♚ y y', 'b y y y:♚', 'g:♚ g p y', 'g p p:♚ p'],
  ],
  minesweeper: [
    ['o:1 o:1 o:1', 'o:1 .* o:1', 'o:1 o:1 o:1'],
    ['.* o:2 .*', 'o:1 o:2 o:1'],
  ],
  nonogram: [['c:3_1 . . . . .'], ['c:3_1 i i i . i']],
  'number-merge': [
    ['o:2 o:2 . y:4', 'y:4 . y:4 b:8'],
    ['y:4 y:4 . .', 'b:8 b:8 . o*:2'],
  ],
  reversi: [['d w w .*'], ['d d d d*']],
  shikaku: [
    ['. . o:4 .', '. . . o:2', 'o:6 . . .', '. . o:4 .'],
    ['b b b:4 b', 'y y g g:2', 'y:6 y p p', 'y y p:4 p'],
  ],
} satisfies Partial<Record<GameSlug, readonly ExampleBoard[]>>;

export const hasRuleExample = (slug: GameSlug): slug is keyof typeof RULE_EXAMPLES =>
  slug in RULE_EXAMPLES;

export function readSquare(word: string): ExampleSquare {
  const [look = '.', text = ''] = word.split(':');
  const tone = EXAMPLE_TONES[look.replace('*', '') as keyof typeof EXAMPLE_TONES];

  return { isMarked: look.endsWith('*'), text: text.replaceAll('_', ' '), tone };
}
