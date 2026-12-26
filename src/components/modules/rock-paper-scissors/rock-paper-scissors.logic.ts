import type { Difficulty } from '@/types/game';

import { chance, pick, weightedPick } from '@/libraries/utilities/game/random';

export const MOVES = ['rock', 'paper', 'scissors'] as const;
export type Move = (typeof MOVES)[number];

export const isMove = (value: unknown): value is Move =>
  typeof value === 'string' && (MOVES as readonly string[]).includes(value);

const BEATS: Record<Move, Move> = { paper: 'rock', rock: 'scissors', scissors: 'paper' };

/** The move that beats `move`. */
export const counterTo = (move: Move): Move =>
  MOVES.find((otherMove) => BEATS[otherMove] === move) as Move;

/**
 * CPU move. It sees only your past moves (never your current pick).
 *  - easy: pure chance
 *  - medium: sometimes counters the move you play most
 *  - hard: also learns what you tend to play after your last move, and counters that
 */
export function chooseCpuMove(yourHistory: readonly Move[], difficulty: Difficulty): Move {
  if (difficulty === 'easy' || yourHistory.length < 2) return pick(MOVES);

  const frequency = (moves: readonly Move[]) =>
    MOVES.map((move) => ({ count: moves.filter((otherMove) => otherMove === move).length, move }));

  if (difficulty === 'medium') {
    if (!chance(0.5)) return pick(MOVES);

    const top = frequency(yourHistory).sort(
      (firstEntry, secondEntry) => secondEntry.count - firstEntry.count
    )[0] as {
      count: number;
      move: Move;
    };

    return counterTo(top.move);
  }

  const last = yourHistory[yourHistory.length - 1] as Move;
  const followers: Move[] = [];

  for (let index = 0; index < yourHistory.length - 1; index++) {
    if (yourHistory[index] === last) followers.push(yourHistory[index + 1] as Move);
  }

  const model = followers.length >= 2 ? followers : yourHistory;
  const predicted = weightedPick(frequency(model), (finder) => finder.count + 0.25).move;

  return chance(0.8) ? counterTo(predicted) : pick(MOVES);
}

export function compareMoves(firstMove: Move, secondMove: Move): 'draw' | 'first' | 'second' {
  if (firstMove === secondMove) return 'draw';

  return BEATS[firstMove] === secondMove ? 'first' : 'second';
}
