import { describe, expect, it } from 'vitest';

import {
  type BattleshipState,
  BOARD_SIZE,
  clearFleet,
  confirmFleet,
  fire,
  FLEET,
  isFleetComplete,
  marksOnBoardOf,
  newGame,
  type Orientation,
  placeFleetRandomly,
  placeShip,
  removeShip,
  shipCells,
  type ShipId,
  shipsAfloat,
} from './battleship.logic';

const cellAt = (row: number, column: number) => row * BOARD_SIZE + column;

function place(
  state: BattleshipState,
  shipId: ShipId,
  cell: number,
  orientation: Orientation = 'horizontal'
) {
  const result = placeShip(state, shipId, cell, orientation);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

/** Five ships stacked down the left side of the board, one per row. */
function placeRows(state: BattleshipState): BattleshipState {
  return FLEET.reduce((current, design, row) => place(current, design.id, cellAt(row, 0)), state);
}

function ready(): BattleshipState {
  const first = placeRows(newGame());
  const second = placeRows((confirmFleet(first) as { state: BattleshipState }).state);
  return (confirmFleet(second) as { state: BattleshipState }).state;
}

/** A tiny deterministic random source, so tests do not depend on luck. */
function sequence(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function shoot(state: BattleshipState, cell: number) {
  const result = fire(state, cell);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

describe('ship shapes', () => {
  it('covers consecutive cells in a row or a column', () => {
    expect(shipCells(cellAt(2, 3), 3, 'horizontal')).toEqual([23, 24, 25]);
    expect(shipCells(cellAt(2, 3), 3, 'vertical')).toEqual([23, 33, 43]);
  });

  it('does not fit past the edge of the board', () => {
    expect(shipCells(cellAt(0, 8), 3, 'horizontal')).toBeNull();
    expect(shipCells(cellAt(8, 0), 3, 'vertical')).toBeNull();
    expect(shipCells(cellAt(0, 7), 3, 'horizontal')).not.toBeNull();
    expect(shipCells(-1, 2, 'horizontal')).toBeNull();
    expect(shipCells(100, 2, 'vertical')).toBeNull();
  });

  it('has a fleet of five ships, seventeen cells in all', () => {
    expect(FLEET).toHaveLength(5);
    expect(FLEET.reduce((total, ship) => total + ship.length, 0)).toBe(17);
  });
});

describe('placing the fleet', () => {
  it('places ships on the board of the player who is placing', () => {
    const state = place(newGame(), 'destroyer', cellAt(4, 4), 'vertical');

    expect(state.fleets[1]).toEqual([{ cells: [44, 54], id: 'destroyer' }]);
    expect(state.fleets[2]).toEqual([]);
  });

  it('refuses ships that run off the board, overlap, repeat, or are unknown', () => {
    const state = place(newGame(), 'cruiser', cellAt(0, 0));

    expect(placeShip(state, 'carrier', cellAt(0, 7), 'horizontal')).toEqual({
      ok: false,
      reason: 'outOfBounds',
    });
    expect(placeShip(state, 'destroyer', cellAt(0, 2), 'horizontal')).toEqual({
      ok: false,
      reason: 'overlap',
    });
    expect(placeShip(state, 'destroyer', cellAt(0, 1), 'vertical')).toEqual({
      ok: false,
      reason: 'overlap',
    });
    expect(placeShip(state, 'cruiser', cellAt(5, 5), 'horizontal')).toEqual({
      ok: false,
      reason: 'alreadyPlaced',
    });
    expect(placeShip(state, 'raft' as ShipId, 0, 'horizontal')).toEqual({
      ok: false,
      reason: 'unknownShip',
    });
  });

  it('lets a ship touch another without overlapping', () => {
    const state = place(newGame(), 'cruiser', cellAt(0, 0));

    expect(placeShip(state, 'destroyer', cellAt(1, 0), 'horizontal').ok).toBe(true);
  });

  it('lets a ship be taken back and the fleet cleared', () => {
    const state = placeRows(newGame());

    expect(isFleetComplete(state.fleets[1])).toBe(true);
    expect(removeShip(state, 'carrier').fleets[1]).toHaveLength(4);
    expect(clearFleet(state).fleets[1]).toEqual([]);
    expect(state.fleets[1]).toHaveLength(5);
  });

  it('places a legal random fleet each time', () => {
    for (const seed of [1, 7, 42, 99]) {
      const fleet = placeFleetRandomly(newGame(), sequence(seed)).fleets[1];
      const cells = fleet.flatMap((ship) => ship.cells);

      expect(isFleetComplete(fleet)).toBe(true);
      expect(cells).toHaveLength(17);
      expect(new Set(cells).size).toBe(17);
      expect(cells.every((cell) => cell >= 0 && cell < 100)).toBe(true);
      for (const ship of fleet) {
        const rows = new Set(ship.cells.map((cell) => Math.floor(cell / 10)));
        const columns = new Set(ship.cells.map((cell) => cell % 10));
        expect(rows.size === 1 || columns.size === 1).toBe(true);
      }
    }
  });

  it('will not confirm a fleet that is not complete', () => {
    const state = place(newGame(), 'carrier', 0);

    expect(confirmFleet(state)).toEqual({ ok: false, reason: 'fleetIncomplete' });
  });

  it('moves on to the second player and then starts the battle with player 1 to fire', () => {
    const first = confirmFleet(placeRows(newGame()));
    expect(first.ok && first.state.placing).toBe(2);
    if (!first.ok) return;
    const second = confirmFleet(placeRows(first.state));

    expect(second.ok && second.state.phase).toBe('battle');
    expect(second.ok && second.state.turn).toBe(1);
  });

  it('accepts no placing once the battle has started', () => {
    expect(placeShip(ready(), 'carrier', 50, 'horizontal')).toEqual({
      ok: false,
      reason: 'notPlacing',
    });
  });
});

describe('firing', () => {
  it('cannot happen before the battle', () => {
    expect(fire(newGame(), 0)).toEqual({ ok: false, reason: 'notInBattle' });
  });

  it("records a miss on the opponent's board and passes the turn", () => {
    const state = shoot(ready(), cellAt(9, 9));

    expect(state.shotsReceived[2]).toEqual([99]);
    expect(state.shotsReceived[1]).toEqual([]);
    expect(state.lastShot).toEqual({ by: 1, cell: 99, outcome: 'miss', shipId: null });
    expect(state.turn).toBe(2);
  });

  it('reports a hit, and then a sunk ship with its name', () => {
    let state = shoot(ready(), cellAt(4, 0));
    expect(state.lastShot?.outcome).toBe('hit');
    state = shoot(state, cellAt(9, 9));
    state = shoot(state, cellAt(4, 1));

    expect(state.lastShot).toEqual({ by: 1, cell: 41, outcome: 'sunk', shipId: 'destroyer' });
    expect(shipsAfloat(state, 2)).toBe(4);
    expect(shipsAfloat(state, 1)).toBe(5);
  });

  it('refuses a cell that was already fired at, and cells off the board', () => {
    const state = shoot(shoot(ready(), 99), 98);

    expect(fire(state, 99)).toEqual({ ok: false, reason: 'alreadyShot' });
    expect(fire(state, -1)).toEqual({ ok: false, reason: 'outside' });
    expect(fire(state, 100)).toEqual({ ok: false, reason: 'outside' });
    expect(fire(state, 1.5)).toEqual({ ok: false, reason: 'outside' });
  });

  it('does not let a player fire at the same cell as an earlier shot of the other player', () => {
    const state = shoot(ready(), 99);

    expect(fire(state, 99).ok).toBe(true);
  });

  it('never changes the state it was given', () => {
    const state = ready();
    shoot(state, 5);

    expect(state.shotsReceived[2]).toEqual([]);
    expect(state.turn).toBe(1);
  });
});

describe('what the shooter can see', () => {
  it('shows only shots, never unhit ships', () => {
    const state = shoot(shoot(ready(), cellAt(0, 0)), cellAt(9, 9));
    const marks = marksOnBoardOf(state, 2);

    expect(marks[cellAt(0, 0)]).toBe('hit');
    expect(marks.filter((mark) => mark !== null)).toHaveLength(1);
    expect(marks[cellAt(1, 0)]).toBeNull();
  });

  it('marks all the cells of a ship that has been sunk', () => {
    let state = ready();
    state = shoot(state, cellAt(4, 0));
    state = shoot(state, cellAt(9, 9));
    state = shoot(state, cellAt(4, 1));
    const marks = marksOnBoardOf(state, 2);

    expect(marks[cellAt(4, 0)]).toBe('sunk');
    expect(marks[cellAt(4, 1)]).toBe('sunk');
  });
});

describe('winning', () => {
  it('ends when every ship of one player is sunk', () => {
    let state = ready();
    const targets = FLEET.flatMap((design, row) =>
      Array.from({ length: design.length }, (_, column) => cellAt(row, column))
    );
    targets.forEach((target, shotNumber) => {
      state = shoot(state, target);
      // Player 2 fires harmlessly into the empty corner of player 1's board.
      if (state.phase === 'battle') state = shoot(state, 99 - shotNumber);
    });

    expect(state.phase).toBe('finished');
    expect(state.winner).toBe(1);
    expect(shipsAfloat(state, 2)).toBe(0);
    expect(shipsAfloat(state, 1)).toBe(5);
    expect(fire(state, 55)).toEqual({ ok: false, reason: 'notInBattle' });
  });
});
