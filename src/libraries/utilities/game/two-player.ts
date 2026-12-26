/** The two sides of a game played on one device. Player 1 always moves first. */
export type Player = 1 | 2;

export const PLAYERS: readonly Player[] = [1, 2];

export const opponentOf = (player: Player): Player => (player === 1 ? 2 : 1);

/** The same, from the point of view of one of the two people playing on their own devices. */
export function outcomeFor(
  winner: null | Player,
  localPlayer: null | Player
): 'draw' | 'lose' | 'win' {
  if (localPlayer === null) return outcomeOf(winner);
  if (winner === null) return 'draw';

  return winner === localPlayer ? 'win' : 'lose';
}

/** How a finished game is reported to the game template: a win means that player 1 won. */
export function outcomeOf(winner: null | Player): 'draw' | 'lose' | 'win' {
  if (winner === null) return 'draw';

  return winner === 1 ? 'win' : 'lose';
}
