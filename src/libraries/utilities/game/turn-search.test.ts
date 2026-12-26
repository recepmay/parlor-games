import { describe, expect, it } from 'vitest';

import { chooseTurnMove, type TurnGame } from './turn-search';
import { opponentOf, type Player } from './two-player';

/** Take one or two from a pile. Whoever takes the last one wins. */
interface PileState {
  size: number;
  turn: Player;
}

const PILE_GAME: TurnGame<PileState, number> = {
  listMoves: ({ size }) => [1, 2].filter((count) => count <= size),
  play: ({ size, turn }, count) => ({ size: size - count, turn: opponentOf(turn) }),
  score: ({ size, turn }, player) => (size > 0 ? 0 : turn === player ? -1 : 1),
  turnOf: ({ turn }) => turn,
};

const pileOf = (size: number, turn: Player): PileState => ({ size, turn });

const NEVER_A_MISTAKE = () => 0.99;

describe('chooseTurnMove', () => {
  it('leaves the other player a losing pile', () => {
    expect(chooseTurnMove(PILE_GAME, pileOf(4, 2), 'hard', NEVER_A_MISTAKE)).toBe(1);
    expect(chooseTurnMove(PILE_GAME, pileOf(5, 2), 'hard', NEVER_A_MISTAKE)).toBe(2);
  });

  it('takes a win that is one move away on every level', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      expect(chooseTurnMove(PILE_GAME, pileOf(2, 1), level, NEVER_A_MISTAKE)).toBe(2);
    }
  });

  it('sometimes plays any legal move on the easy level', () => {
    expect(chooseTurnMove(PILE_GAME, pileOf(2, 1), 'easy', () => 0)).toBe(1);
  });

  it('has no move when the game is over', () => {
    expect(chooseTurnMove(PILE_GAME, pileOf(0, 1), 'hard')).toBeUndefined();
  });
});
