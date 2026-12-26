export type ShipJoin = 'down' | 'right';

/**
 * Which way each cell of a ship goes on into the next cell of the same ship. A board draws the gap
 * there in the ship's colour, so two ships that touch still look like two ships.
 */
export function shipJoins(
  ships: readonly { cells: readonly number[] }[],
  columns: number
): ReadonlyMap<number, ShipJoin> {
  const joins = new Map<number, ShipJoin>();

  for (const { cells } of ships) {
    for (const cell of cells) {
      if (cells.includes(cell + 1)) joins.set(cell, 'right');
      else if (cells.includes(cell + columns)) joins.set(cell, 'down');
    }
  }

  return joins;
}
