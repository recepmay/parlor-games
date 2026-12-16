'use client';

import type { ComponentType } from 'react';

import dynamic from 'next/dynamic';

import type { GameSlug } from '@/libraries/constants/games';
import type { GameProps } from '@/types/game';

import GameSkeleton from '@/components/atoms/game-skeleton/game-skeleton';

/**
 * Each game is its own client-only chunk: games use randomness and timers on
 * first render, and visitors only download the game they open.
 * Next.js reads the options of `dynamic()` at build time, so each call has to spell
 * them out as an inline object literal rather than share a constant.
 */
const registry: Record<GameSlug, ComponentType<GameProps>> = {
  ballpark: dynamic(() => import('@/components/modules/ballpark/ballpark'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'brand-quiz': dynamic(() => import('@/components/modules/brand-quiz/brand-quiz'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  bullseye: dynamic(() => import('@/components/modules/bullseye/bullseye'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  capitals: dynamic(() => import('@/components/modules/capitals/capitals'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  catapult: dynamic(() => import('@/components/modules/catapult/catapult'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'clean-cut': dynamic(() => import('@/components/modules/clean-cut/clean-cut'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'dead-stop': dynamic(() => import('@/components/modules/dead-stop/dead-stop'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'emoji-cinema': dynamic(() => import('@/components/modules/emoji-cinema/emoji-cinema'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'fill-the-word': dynamic(() => import('@/components/modules/fill-the-word/fill-the-word'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'five-letters': dynamic(() => import('@/components/modules/five-letters/five-letters'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'flag-quiz': dynamic(() => import('@/components/modules/flag-quiz/flag-quiz'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'four-in-a-row': dynamic(() => import('@/components/modules/four-in-a-row/four-in-a-row'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'game-2048': dynamic(() => import('@/components/modules/game-2048/game-2048'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  hangman: dynamic(() => import('@/components/modules/hangman/hangman'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'high-card': dynamic(() => import('@/components/modules/high-card/high-card'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'inner-clock': dynamic(() => import('@/components/modules/inner-clock/inner-clock'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'landmark-pin': dynamic(() => import('@/components/modules/landmark-pin/landmark-pin'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'line-up': dynamic(() => import('@/components/modules/line-up/line-up'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'map-hunt': dynamic(() => import('@/components/modules/map-hunt/map-hunt'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'memory-grid': dynamic(() => import('@/components/modules/memory-grid/memory-grid'), {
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
  'owl-run': dynamic(() => import('@/components/modules/owl-run/owl-run'), {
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
  'quick-type': dynamic(() => import('@/components/modules/quick-type/quick-type'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'ring-push': dynamic(() => import('@/components/modules/ring-push/ring-push'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'rock-paper-scissors': dynamic(
    () => import('@/components/modules/rock-paper-scissors/rock-paper-scissors'),
    { loading: () => <GameSkeleton />, ssr: false }
  ),
  scramble: dynamic(() => import('@/components/modules/scramble/scramble'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'sealed-bids': dynamic(() => import('@/components/modules/sealed-bids/sealed-bids'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'sink-the-fleet': dynamic(() => import('@/components/modules/sink-the-fleet/sink-the-fleet'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'snake-run': dynamic(() => import('@/components/modules/snake-run/snake-run'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'tic-tac-toe': dynamic(() => import('@/components/modules/tic-tac-toe/tic-tac-toe'), {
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
  'wall-race': dynamic(() => import('@/components/modules/wall-race/wall-race'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'which-is-more': dynamic(() => import('@/components/modules/which-is-more/which-is-more'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
  'word-hunt': dynamic(() => import('@/components/modules/word-hunt/word-hunt'), {
    loading: () => <GameSkeleton />,
    ssr: false,
  }),
};

export interface GameLoaderProps extends GameProps {
  slug: GameSlug;
}

function GameLoader({ slug, ...props }: GameLoaderProps) {
  const Game = registry[slug];
  return <Game {...props} />;
}

GameLoader.displayName = 'GameLoader';

export default GameLoader;
