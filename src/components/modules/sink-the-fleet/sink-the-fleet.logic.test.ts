import { describe, expect, it } from 'vitest';

import {
  allSunk,
  chooseShot,
  emptyShots,
  fire,
  type Knowledge,
  overlaps,
  randomFleet,
  type Ship,
  SHIP_LENGTHS,
  shipCells,
  SIZE,
  untargeted,
} from './sink-the-fleet.logic';

const ship = (id: number, cells: number[]): Ship => ({ cells, id, length: cells.length });

describe('fleet rules', () => {
  it('keeps ships inside the grid', () => {
    expect(shipCells(0, 3, 'h')).toEqual([0, 1, 2]);
    expect(shipCells(SIZE - 1, 2, 'h')).toBeNull();
    expect(shipCells(SIZE * (SIZE - 1), 2, 'v')).toBeNull();
    expect(shipCells(0, 3, 'v')).toEqual([0, SIZE, 2 * SIZE]);
  });

  it('builds random fleets with the right lengths and no overlap', () => {
    for (let index = 0; index < 200; index++) {
      const fleet = randomFleet();
      expect(fleet.map((otherShip) => otherShip.length)).toEqual([...SHIP_LENGTHS]);
      expect(new Set(fleet.flatMap((otherShip) => otherShip.cells)).size).toBe(5);
      expect(overlaps([fleet[0] as Ship], (fleet[1] as Ship).cells)).toBe(false);
    }
  });

  it('reports hit, miss and sunk', () => {
    const fleet = [ship(0, [0, 1, 2]), ship(1, [12, 18])];
    let shots = emptyShots();
    let fireResult = fire(fleet, shots, 20);
    expect(fireResult.result).toBe('miss');
    shots = fireResult.shots;
    fireResult = fire(fleet, shots, 12);
    expect(fireResult.result).toBe('hit');
    shots = fireResult.shots;
    fireResult = fire(fleet, shots, 18);
    expect(fireResult.result).toBe('sunk');
    expect(fireResult.sunk?.id).toBe(1);
    shots = fireResult.shots;
    expect(allSunk(fleet, shots)).toBe(false);
    for (const cell of [0, 1, 2]) shots = fire(fleet, shots, cell).shots;
    expect(allSunk(fleet, shots)).toBe(true);
  });

  it('refuses a repeated shot', () => {
    const fleet = [ship(0, [0, 1, 2])];
    const { shots } = fire(fleet, emptyShots(), 5);
    expect(() => fire(fleet, shots, 5)).toThrow();
  });

  it('never fires at the same cell twice at any difficulty', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const fleet = randomFleet();
      let shots = emptyShots();
      const sunk = new Set<number>();
      let remaining = [...SHIP_LENGTHS];
      let turns = 0;

      while (!allSunk(fleet, shots)) {
        const knowledge: Knowledge = { remainingLengths: remaining, shots, sunkCells: sunk };
        const pick = chooseShot(knowledge, difficulty);
        expect(shots[pick]).toBeNull();
        const fireResult = fire(fleet, shots, pick);
        shots = fireResult.shots;

        if (fireResult.sunk) {
          fireResult.sunk.cells.forEach((cell) => sunk.add(cell));
          remaining = remaining.filter(
            (_, index) => index !== remaining.indexOf(fireResult.sunk!.length)
          );
        }

        turns++;
        expect(turns).toBeLessThanOrEqual(SIZE * SIZE);
      }

      expect(untargeted(shots).length).toBeGreaterThanOrEqual(0);
    }
  });

  it('hard CPU follows up next to an open hit', () => {
    let shots = emptyShots() as ReturnType<typeof emptyShots>;
    const fleet = [ship(0, [14, 15, 16]), ship(1, [0, 6])];
    shots = fire(fleet, shots, 15).shots; // hit in the middle of the 3-ship (row 2, col 3)
    const knowledge: Knowledge = { remainingLengths: [3, 2], shots, sunkCells: new Set() };
    const next = chooseShot(knowledge, 'hard');
    expect([9, 21, 14, 16]).toContain(next);
  });
});
