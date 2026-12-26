'use client';

import type { ComponentType } from 'react';

import dynamic from 'next/dynamic';

import type { GameSlug } from '@/libraries/constants/games';
import type { LevelGameSlug } from '@/libraries/constants/level-games';
import type { GameProps, Level, LevelGameProps } from '@/types/game';

import GameSkeleton from '@/components/atoms/game-skeleton/game-skeleton';
import { hasFiveLevels, toDifficulty } from '@/libraries/constants/level-games';

/**
 * Each game is its own client-only chunk: games use randomness and timers on
 * first render, and visitors only download the game they open.
 * Next.js reads the options of `dynamic()` at build time, so each call has to spell
 * them out as an inline object literal rather than share a constant.
 */
const registry: Record<Exclude<GameSlug, LevelGameSlug>, ComponentType<GameProps>> = {
  'all-lights-off': dynamic(() => import('@/components/modules/all-lights-off/all-lights-off'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  arrows: dynamic(() => import('@/components/modules/arrows/arrows'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  ballpark: dynamic(() => import('@/components/modules/ballpark/ballpark'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'brand-quiz': dynamic(() => import('@/components/modules/brand-quiz/brand-quiz'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  categories: dynamic(() => import('@/components/modules/categories/categories'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  checkers: dynamic(() => import('@/components/modules/checkers/checkers'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'clean-cut': dynamic(() => import('@/components/modules/clean-cut/clean-cut'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'color-flood': dynamic(() => import('@/components/modules/color-flood/color-flood'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'color-recall': dynamic(() => import('@/components/modules/color-recall/color-recall'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'dead-stop': dynamic(() => import('@/components/modules/dead-stop/dead-stop'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'dots-and-boxes': dynamic(() => import('@/components/modules/dots-and-boxes/dots-and-boxes'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'dragon-nap': dynamic(() => import('@/components/modules/dragon-nap/dragon-nap'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'fifteen-puzzle': dynamic(() => import('@/components/modules/fifteen-puzzle/fifteen-puzzle'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'find-the-pairs': dynamic(() => import('@/components/modules/find-the-pairs/find-the-pairs'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'first-to-tap': dynamic(() => import('@/components/modules/first-to-tap/first-to-tap'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'five-in-a-row': dynamic(() => import('@/components/modules/five-in-a-row/five-in-a-row'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'five-letters': dynamic(() => import('@/components/modules/five-letters/five-letters'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'four-in-a-row': dynamic(() => import('@/components/modules/four-in-a-row/four-in-a-row'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'grid-recall': dynamic(() => import('@/components/modules/grid-recall/grid-recall'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'guess-the-number': dynamic(
    () => import('@/components/modules/guess-the-number/guess-the-number'),
    {
      loading: () => <GameSkeleton />,
      ssr: false,
    }
  ),
  'hidden-code': dynamic(() => import('@/components/modules/hidden-code/hidden-code'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'high-card': dynamic(() => import('@/components/modules/high-card/high-card'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'higher-or-lower': dynamic(() => import('@/components/modules/higher-or-lower/higher-or-lower'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'hot-potato': dynamic(() => import('@/components/modules/hot-potato/hot-potato'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'inner-clock': dynamic(() => import('@/components/modules/inner-clock/inner-clock'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  jigsaw: dynamic(() => import('@/components/modules/jigsaw/jigsaw'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  kings: dynamic(() => import('@/components/modules/kings/kings'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'line-up': dynamic(() => import('@/components/modules/line-up/line-up'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  mancala: dynamic(() => import('@/components/modules/mancala/mancala'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'math-duel': dynamic(() => import('@/components/modules/math-duel/math-duel'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'maze-escape': dynamic(() => import('@/components/modules/maze-escape/maze-escape'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'maze-race': dynamic(() => import('@/components/modules/maze-race/maze-race'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  minesweeper: dynamic(() => import('@/components/modules/minesweeper/minesweeper'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'mole-hole': dynamic(() => import('@/components/modules/mole-hole/mole-hole'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  nim: dynamic(() => import('@/components/modules/nim/nim'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  nonogram: dynamic(() => import('@/components/modules/nonogram/nonogram'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'number-detective': dynamic(
    () => import('@/components/modules/number-detective/number-detective'),
    {
      loading: () => <GameSkeleton />,
      ssr: false,
    }
  ),
  'number-merge': dynamic(() => import('@/components/modules/number-merge/number-merge'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'odd-one-out': dynamic(() => import('@/components/modules/odd-one-out/odd-one-out'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'one-move-ahead': dynamic(() => import('@/components/modules/one-move-ahead/one-move-ahead'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'paddle-duel': dynamic(() => import('@/components/modules/paddle-duel/paddle-duel'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'paper-soccer': dynamic(() => import('@/components/modules/paper-soccer/paper-soccer'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'pattern-echo': dynamic(() => import('@/components/modules/pattern-echo/pattern-echo'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'penalty-shootout': dynamic(
    () => import('@/components/modules/penalty-shootout/penalty-shootout'),
    { loading: () => <GameSkeleton />, ssr: false }
  ),
  'plate-code': dynamic(() => import('@/components/modules/plate-code/plate-code'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'reaction-test': dynamic(() => import('@/components/modules/reaction-test/reaction-test'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  reversi: dynamic(() => import('@/components/modules/reversi/reversi'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'ring-push': dynamic(() => import('@/components/modules/ring-push/ring-push'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'ring-sort': dynamic(() => import('@/components/modules/ring-sort/ring-sort'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'rock-paper-scissors': dynamic(
    () => import('@/components/modules/rock-paper-scissors/rock-paper-scissors'),
    { loading: () => <GameSkeleton />, ssr: false }
  ),
  'sea-battle': dynamic(() => import('@/components/modules/sea-battle/sea-battle'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'sealed-bids': dynamic(() => import('@/components/modules/sealed-bids/sealed-bids'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'secret-sketch': dynamic(() => import('@/components/modules/secret-sketch/secret-sketch'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'shape-shifter': dynamic(() => import('@/components/modules/shape-shifter/shape-shifter'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  shikaku: dynamic(() => import('@/components/modules/shikaku/shikaku'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'sink-the-fleet': dynamic(() => import('@/components/modules/sink-the-fleet/sink-the-fleet'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'spot-the-difference': dynamic(
    () => import('@/components/modules/spot-the-difference/spot-the-difference'),
    {
      loading: () => <GameSkeleton />,
      ssr: false,
    }
  ),
  'steady-dart': dynamic(() => import('@/components/modules/steady-dart/steady-dart'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  sudoku: dynamic(() => import('@/components/modules/sudoku/sudoku'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'symbol-snap': dynamic(() => import('@/components/modules/symbol-snap/symbol-snap'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'table-hockey': dynamic(() => import('@/components/modules/table-hockey/table-hockey'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  tangram: dynamic(() => import('@/components/modules/tangram/tangram'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'territory-capture': dynamic(
    () => import('@/components/modules/territory-capture/territory-capture'),
    {
      loading: () => <GameSkeleton />,
      ssr: false,
    }
  ),
  'tic-tac-toe': dynamic(() => import('@/components/modules/tic-tac-toe/tic-tac-toe'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'tight-harbour': dynamic(() => import('@/components/modules/tight-harbour/tight-harbour'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'top-answer': dynamic(() => import('@/components/modules/top-answer/top-answer'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'tower-stack': dynamic(() => import('@/components/modules/tower-stack/tower-stack'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'train-tracks': dynamic(() => import('@/components/modules/train-tracks/train-tracks'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'typing-race': dynamic(() => import('@/components/modules/typing-race/typing-race'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'vanishing-maze': dynamic(() => import('@/components/modules/vanishing-maze/vanishing-maze'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'wall-race': dynamic(() => import('@/components/modules/wall-race/wall-race'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'which-is-more': dynamic(() => import('@/components/modules/which-is-more/which-is-more'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'wire-cutter': dynamic(() => import('@/components/modules/wire-cutter/wire-cutter'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'word-chain': dynamic(() => import('@/components/modules/word-chain/word-chain'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'word-search': dynamic(() => import('@/components/modules/word-search/word-search'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'word-tug': dynamic(() => import('@/components/modules/word-tug/word-tug'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
};

/** The games with five levels, see `level-games.ts`. */
const levelRegistry: Record<LevelGameSlug, ComponentType<LevelGameProps>> = {
  'ball-and-bricks': dynamic(() => import('@/components/modules/ball-and-bricks/ball-and-bricks'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'busy-crossing': dynamic(() => import('@/components/modules/busy-crossing/busy-crossing'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  capitals: dynamic(() => import('@/components/modules/capitals/capitals'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'catch-it': dynamic(() => import('@/components/modules/catch-it/catch-it'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'color-gates': dynamic(() => import('@/components/modules/color-gates/color-gates'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'crumb-chase': dynamic(() => import('@/components/modules/crumb-chase/crumb-chase'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'desert-dash': dynamic(() => import('@/components/modules/desert-dash/desert-dash'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'emoji-cinema': dynamic(() => import('@/components/modules/emoji-cinema/emoji-cinema'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'endless-jumper': dynamic(() => import('@/components/modules/endless-jumper/endless-jumper'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'falling-colors': dynamic(() => import('@/components/modules/falling-colors/falling-colors'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'fill-the-word': dynamic(() => import('@/components/modules/fill-the-word/fill-the-word'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'flag-quiz': dynamic(() => import('@/components/modules/flag-quiz/flag-quiz'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'gap-glider': dynamic(() => import('@/components/modules/gap-glider/gap-glider'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  hangman: dynamic(() => import('@/components/modules/hangman/hangman'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'helicopter-escape': dynamic(
    () => import('@/components/modules/helicopter-escape/helicopter-escape'),
    {
      loading: () => <GameSkeleton />,
      ssr: false,
    }
  ),
  'landmark-pin': dynamic(() => import('@/components/modules/landmark-pin/landmark-pin'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'map-hunt': dynamic(() => import('@/components/modules/map-hunt/map-hunt'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'saucer-storm': dynamic(() => import('@/components/modules/saucer-storm/saucer-storm'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  scramble: dynamic(() => import('@/components/modules/scramble/scramble'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'snake-run': dynamic(() => import('@/components/modules/snake-run/snake-run'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'tap-the-tiles': dynamic(() => import('@/components/modules/tap-the-tiles/tap-the-tiles'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'target-hunter': dynamic(() => import('@/components/modules/target-hunter/target-hunter'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'trivia-quiz': dynamic(() => import('@/components/modules/trivia-quiz/trivia-quiz'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'true-or-false': dynamic(() => import('@/components/modules/true-or-false/true-or-false'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
};

export interface GameLoaderProps extends Omit<GameProps, 'difficulty'> {
  difficulty: Level;
  slug: GameSlug;
}

function GameLoader({ difficulty, slug, ...props }: GameLoaderProps) {
  if (hasFiveLevels(slug)) {
    const LevelGame = levelRegistry[slug];

    return <LevelGame difficulty={difficulty} {...props} />;
  }

  const Game = registry[slug];

  return <Game difficulty={toDifficulty(difficulty)} {...props} />;
}

GameLoader.displayName = 'GameLoader';

export default GameLoader;
