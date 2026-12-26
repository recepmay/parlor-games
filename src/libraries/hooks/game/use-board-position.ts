'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { RunProgress } from '@/types/game';

import { useLater } from '@/libraries/hooks/browser/use-later';

import { useKeepRun, useRunStart } from './use-kept-run';

/**
 * A game reports its result about a second after the last move. Looking back takes that last
 * position off the board, so it has to wait until the result is in.
 */
export const LOOK_BACK_DELAY_MILLISECONDS = 1300;

export interface BoardControls {
  canTakeBack: boolean;
  /** Set once the game is over: a walk through its positions. */
  review: BoardReview | null;
  takeBack: () => void;
}

export interface BoardPositionOptions<Position> {
  /** Only for a game that starts without a board, because there is something to choose first. */
  createExample?: () => Position;
  createStart: () => Position;
  isOver: (position: Position) => boolean;
  progress: RunProgress | undefined;
  /** The position after the move that the computer would make on the hard level. */
  suggest?: (position: NonNullable<Position>) => null | Position;
}

export interface BoardReview {
  /** What the hard computer thinks of the next move: shown on the board, or null when it is not. */
  advice: 'other' | 'same' | null;
  /** False for a game whose computer cannot play for both sides. */
  hasAdvice: boolean;
  /** How many moves were made before the position on the board. */
  move: number;
  moveCount: number;
  showMove: (move: number) => void;
  toggleAdvice: () => void;
}

/**
 * The position of a board game with everything around it: it is kept on the device after every move,
 * a person can take back the moves they made on this device, and afterwards the whole game can be
 * looked at again. `play` is for the moves made here, and `setPosition` for the moves of the
 * computer and of people elsewhere. While `isReviewing`, the board shows the past, and nobody moves.
 */
export function useBoardPosition<Position extends null | object>({
  createExample,
  createStart,
  isOver,
  progress,
  suggest,
}: BoardPositionOptions<Position>) {
  const start = useRunStart(
    progress,
    () => ({ hasHelp: false, position: createStart() }),
    createExample && (() => ({ hasHelp: false, position: createExample() }))
  );

  const [current, setCurrent] = useState(start.position);
  const [earlier, setEarlier] = useState<readonly Position[]>([]);

  // Every position of the game, in order. A game that is still being set up has none yet.
  const [positions, setPositions] = useState<ReadonlyArray<NonNullable<Position>>>(() =>
    start.position === null ? [] : [start.position as NonNullable<Position>]
  );

  const [reviewed, setReviewed] = useState<null | { isAdvised: boolean; move: number }>(null);
  // Somebody who took a move back had help, also when the page was closed in between.
  const [hasHelp, setHasHelp] = useState(start.hasHelp);
  const isFinished = isOver(current);
  const [canLookBack, setCanLookBack] = useState(false);
  const later = useLater();
  useEffect(() => {
    if (!isFinished) return;

    return later(() => setCanLookBack(true), LOOK_BACK_DELAY_MILLISECONDS);
  }, [isFinished, later]);

  const isUnderWay = (current !== start.position || hasHelp) && !isFinished;
  const isReviewing = reviewed !== null;

  useKeepRun(progress, isUnderWay ? { hasHelp, position: current } : null);

  const setPosition = useCallback(
    (next: Position) => {
      if (isReviewing) return;
      setCurrent(next);
      if (next !== null) setPositions((all) => [...all, next as NonNullable<Position>]);
    },
    [isReviewing]
  );

  const play = useCallback(
    (next: Position) => {
      if (isReviewing) return;
      setEarlier((all) => [...all, current]);
      setPosition(next);
    },
    [current, isReviewing, setPosition]
  );

  const takeBack = () => {
    const last = earlier.at(-1);
    if (last === undefined) return;
    setEarlier(earlier.slice(0, -1));
    setCurrent(last);
    setPositions(positions.slice(0, positions.findLastIndex((position) => position === last) + 1));
    setHasHelp(true);
  };

  const moveCount = positions.length - 1;
  const shown = reviewed ? positions[reviewed.move] : undefined;
  const isAdvised = reviewed?.isAdvised ?? false;

  // Worked out only when somebody asks, because the hard computer takes its time.
  const advised = useMemo(
    () => (isAdvised && shown && suggest ? suggest(shown) : null),
    // `suggest` depends on nothing but the position it is given.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new function every render
    [isAdvised, shown]
  );

  const review: BoardReview | null =
    canLookBack && isFinished && moveCount > 0
      ? {
          advice:
            reviewed && advised
              ? JSON.stringify(advised) === JSON.stringify(positions[reviewed.move + 1])
                ? 'same'
                : 'other'
              : null,
          hasAdvice: suggest !== undefined,
          move: reviewed?.move ?? moveCount,
          moveCount,
          showMove: (move) =>
            setReviewed(move >= moveCount ? null : { isAdvised: false, move: Math.max(0, move) }),
          toggleAdvice: () => setReviewed(reviewed && { ...reviewed, isAdvised: !isAdvised }),
        }
      : null;

  return {
    controls: {
      canTakeBack: earlier.length > 0 && !isFinished,
      review,
      takeBack,
    } satisfies BoardControls,
    hasHelp,
    isReviewing,
    play,
    position: advised ?? shown ?? current,
    setPosition,
  };
}
