import { describe, expect, it } from 'vitest';

import type { Difficulty } from '@/types/game';

import { chooseCpuShot, type EnemyWaters, enemyWatersOf } from './battleship-cpu';
import { parseBattleMessage } from './battleship-messages';
import {
  type BattleshipState,
  BOARD_SIZE,
  type CellMark,
  clearFleet,
  confirmFleet,
  fire,
  FLEET,
  isFleetComplete,
  marksOnBoardOf,
  newGame,
  type Orientation,
  type PlacedShip,
  placeFleetRandomly,
  placeShip,
  receiveReport,
  removeShip,
  revealFleet,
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

const SHIP_ROWS: readonly PlacedShip[] = FLEET.map((design, row) => ({
  cells: Array.from({ length: design.length }, (_, column) => row * BOARD_SIZE + column),
  id: design.id,
}));

const waters = (change: Partial<EnemyWaters> = {}): EnemyWaters => ({
  marks: Array<CellMark>(BOARD_SIZE * BOARD_SIZE).fill(null),
  remainingLengths: [5, 4, 3, 3, 2],
  ...change,
});

const withMarks = (marks: Readonly<Record<number, CellMark>>) =>
  waters().marks.map((mark, cell) => marks[cell] ?? mark);

describe('how the computer shoots', () => {
  it('never fires twice at the same cell, at any level', () => {
    const onlyOpenCell = 57;
    const marks = waters().marks.map<CellMark>((_, cell) =>
      cell === onlyOpenCell ? null : 'miss'
    );

    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      expect(chooseCpuShot(waters({ marks }), difficulty)).toBe(onlyOpenCell);
    }
  });

  it('follows up a hit next to it on medium and hard', () => {
    const marks = withMarks({ 44: 'hit' });

    for (const difficulty of ['medium', 'hard'] as const) {
      expect([34, 43, 45, 54]).toContain(chooseCpuShot(waters({ marks }), difficulty));
    }
  });

  it('carries on along the line of two hits on hard', () => {
    const marks = withMarks({ 44: 'hit', 45: 'hit' });

    expect([43, 46]).toContain(chooseCpuShot(waters({ marks }), 'hard'));
  });

  it('does not chase a ship that has already been sunk', () => {
    const marks = withMarks({ 0: 'sunk', 1: 'sunk' });
    const shot = chooseCpuShot(waters({ marks, remainingLengths: [5, 4, 3, 3] }), 'hard');

    expect([2, 10, 11]).not.toContain(shot);
  });

  it('is told only what a person could see', () => {
    const state: BattleshipState = {
      ...newGame(),
      fleets: { 1: SHIP_ROWS, 2: SHIP_ROWS },
      phase: 'battle',
      shotsReceived: { 1: [0, 99, 40, 41], 2: [] },
    };

    const seen = enemyWatersOf(state, 1);

    expect(seen.marks.flatMap((mark, cell) => (mark ? [[cell, mark]] : []))).toEqual([
      [0, 'hit'],
      [40, 'sunk'],
      [41, 'sunk'],
      [99, 'miss'],
    ]);
    expect(seen.remainingLengths).toEqual([5, 4, 3, 3]);
  });

  it('needs fewer shots the higher the level', () => {
    const averageShots = (difficulty: Difficulty) => {
      const games = 40;
      let shots = 0;
      for (let game = 0; game < games; game++) {
        let state: BattleshipState = {
          ...placeFleetRandomly(newGame(), Math.random),
          phase: 'battle',
          turn: 2,
        };
        while (state.phase === 'battle') {
          const fired = fire(state, chooseCpuShot(enemyWatersOf(state, 1), difficulty));
          if (!fired.ok) throw new Error(fired.reason);
          state = { ...fired.state, turn: 2 };
          shots += 1;
        }
      }
      return shots / games;
    };

    const [easy, medium, hard] = [
      averageShots('easy'),
      averageShots('medium'),
      averageShots('hard'),
    ];
    expect(easy).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(hard);
  });
});

describe('a battle between two devices', () => {
  /** What player 1's device knows: its own fleet, and nothing about the other. */
  const shooterView: BattleshipState = {
    ...newGame(),
    fleets: { 1: SHIP_ROWS, 2: [] },
    phase: 'battle',
  };

  it('marks the answers of the other device', () => {
    const missed = receiveReport(shooterView, { cell: 99, outcome: 'miss', ship: null });
    if (!missed.ok) throw new Error(missed.reason);
    const hit = receiveReport(
      { ...missed.state, turn: 1 },
      { cell: 0, outcome: 'hit', ship: null }
    );
    if (!hit.ok) throw new Error(hit.reason);

    const marks = marksOnBoardOf(hit.state, 2);
    expect(marks[99]).toBe('miss');
    expect(marks[0]).toBe('hit');
    expect(hit.state.turn).toBe(2);
    expect(hit.state.lastShot).toEqual({ by: 1, cell: 0, outcome: 'hit', shipId: null });
  });

  it('shows a ship once it is sunk, and ends when all five are', () => {
    let state = shooterView;
    for (const ship of SHIP_ROWS) {
      ship.cells.forEach((cell, position) => {
        const isLast = position === ship.cells.length - 1;
        const answered = receiveReport(
          { ...state, turn: 1 },
          { cell, outcome: isLast ? 'sunk' : 'hit', ship: isLast ? ship : null }
        );
        if (!answered.ok) throw new Error(answered.reason);
        state = answered.state;
      });
    }

    expect(marksOnBoardOf(state, 2)[0]).toBe('sunk');
    expect(shipsAfloat(state, 2)).toBe(0);
    expect(state.phase).toBe('finished');
    expect(state.winner).toBe(1);
  });

  it('refuses an answer that cannot be true', () => {
    const cruiser = SHIP_ROWS[2] as PlacedShip;

    expect(receiveReport(shooterView, { cell: 20, outcome: 'sunk', ship: cruiser }).ok).toBe(false);
    expect(receiveReport(shooterView, { cell: 20, outcome: 'sunk', ship: null }).ok).toBe(false);
    const once = receiveReport(shooterView, { cell: 5, outcome: 'miss', ship: null });
    if (!once.ok) throw new Error(once.reason);
    expect(
      receiveReport({ ...once.state, turn: 1 }, { cell: 5, outcome: 'hit', ship: null }).ok
    ).toBe(false);
  });

  it('shows the hidden fleet of the winner only when the battle is over', () => {
    expect(revealFleet(shooterView, 2, SHIP_ROWS).fleets[2]).toEqual([]);

    const finished: BattleshipState = { ...shooterView, phase: 'finished', winner: 2 };
    expect(revealFleet(finished, 2, SHIP_ROWS).fleets[2]).toEqual(SHIP_ROWS);
  });

  it('counts five ships afloat before anything is known about them', () => {
    expect(shipsAfloat(shooterView, 2)).toBe(5);
  });
});

describe('messages from another device', () => {
  it('reads the four kinds of message', () => {
    const [carrier] = SHIP_ROWS;
    expect(parseBattleMessage({ kind: 'ready' })).toEqual({ kind: 'ready' });
    expect(parseBattleMessage({ cell: 7, kind: 'shot' })).toEqual({ cell: 7, kind: 'shot' });
    expect(parseBattleMessage({ cell: 4, kind: 'report', outcome: 'sunk', ship: carrier })).toEqual(
      {
        cell: 4,
        kind: 'report',
        outcome: 'sunk',
        ship: carrier,
      }
    );
    expect(parseBattleMessage({ fleet: SHIP_ROWS, kind: 'fleet' })).toEqual({
      fleet: SHIP_ROWS,
      kind: 'fleet',
    });
  });

  it.each([
    null,
    'ready',
    { kind: 'surrender' },
    { cell: 100, kind: 'shot' },
    { cell: 1.5, kind: 'shot' },
    { cell: 4, kind: 'report', outcome: 'maybe', ship: null },
    { cell: 4, kind: 'report', outcome: 'sunk', ship: { cells: [0, 1, 2], id: 'carrier' } },
    { cell: 4, kind: 'report', outcome: 'sunk', ship: { cells: [0, 1, 2, 3, 5], id: 'carrier' } },
    { fleet: SHIP_ROWS.slice(1), kind: 'fleet' },
    { fleet: SHIP_ROWS.map((ship) => ({ ...ship, id: 'carrier' })), kind: 'fleet' },
  ])('ignores %j', (payload) => {
    expect(parseBattleMessage(payload)).toBeNull();
  });
});
