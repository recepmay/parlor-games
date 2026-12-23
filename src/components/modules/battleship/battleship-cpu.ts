import type { Player } from '@/libraries/utilities/two-player';
import type { Difficulty } from '@/types/game';

import { pick } from '@/libraries/utilities/random';

import {
  type BattleshipState,
  BOARD_SIZE,
  type CellMark,
  columnOf,
  FLEET,
  isShipSunk,
  marksOnBoardOf,
  rowOf,
  shipCells,
} from './battleship.logic';

/** A place for a ship that covers known hits is this many times likelier for every hit it covers. */
const HIT_WEIGHT = 25;

/** What a player can see of the other board: the marks of their own shots, and what is still afloat. */
export interface EnemyWaters {
  marks: readonly CellMark[];
  remainingLengths: readonly number[];
}

/**
 * Where the computer fires. Easy shoots at random. Medium looks around a hit, and otherwise only at
 * every second cell, because no ship fits between them. Hard fires where a ship is likeliest to be.
 */
export function chooseCpuShot(waters: EnemyWaters, difficulty: Difficulty): number {
  const { marks } = waters;
  const openCells = marks.flatMap((mark, cell) => (mark === null ? [cell] : []));
  if (difficulty === 'easy') return pick(openCells);

  if (difficulty === 'medium') {
    const besideHits = openCells.filter((cell) =>
      neighboursOf(cell).some((neighbour) => marks[neighbour] === 'hit')
    );
    if (besideHits.length > 0) return pick(besideHits);
    const everySecondCell = openCells.filter((cell) => (rowOf(cell) + columnOf(cell)) % 2 === 0);
    return pick(everySecondCell.length > 0 ? everySecondCell : openCells);
  }

  const density = densityOf(waters);
  const highest = Math.max(...openCells.map((cell) => density[cell] ?? 0));
  return pick(openCells.filter((cell) => density[cell] === highest));
}

/** The defender's board as the shooter sees it. The computer is given this and never the fleet. */
export function enemyWatersOf(state: BattleshipState, defender: Player): EnemyWaters {
  const shots = state.shotsReceived[defender];
  const sunkIds = new Set(
    state.fleets[defender].filter((ship) => isShipSunk(ship, shots)).map((ship) => ship.id)
  );
  return {
    marks: marksOnBoardOf(state, defender),
    remainingLengths: FLEET.filter((design) => !sunkIds.has(design.id)).map(
      (design) => design.length
    ),
  };
}

/** For each cell, how many places of the ships still afloat could cover it. */
function densityOf({ marks, remainingLengths }: EnemyWaters): number[] {
  const density = Array<number>(BOARD_SIZE * BOARD_SIZE).fill(0);
  for (const length of remainingLengths) {
    for (let startCell = 0; startCell < density.length; startCell++) {
      for (const orientation of ['horizontal', 'vertical'] as const) {
        const cells = shipCells(startCell, length, orientation);
        if (!cells || cells.some((cell) => marks[cell] === 'miss' || marks[cell] === 'sunk')) {
          continue;
        }
        const weight = HIT_WEIGHT ** cells.filter((cell) => marks[cell] === 'hit').length;
        for (const cell of cells) density[cell] = (density[cell] ?? 0) + weight;
      }
    }
  }
  return density;
}

function neighboursOf(cell: number): number[] {
  const row = rowOf(cell);
  const column = columnOf(cell);
  return [
    ...(row > 0 ? [cell - BOARD_SIZE] : []),
    ...(row < BOARD_SIZE - 1 ? [cell + BOARD_SIZE] : []),
    ...(column > 0 ? [cell - 1] : []),
    ...(column < BOARD_SIZE - 1 ? [cell + 1] : []),
  ];
}
