import {
  BOARD_SIZE,
  FLEET,
  isFleetComplete,
  type PlacedShip,
  shipCells,
  type ShotOutcome,
  type ShotReport,
} from './battleship.logic';

/**
 * What two devices tell each other. A fleet never leaves the device it was placed on during the
 * battle: the shooter names a cell, and the owner of the fleet answers what was there.
 */
export type BattleMessage =
  | (ShotReport & { kind: 'report' })
  | { cell: number; kind: 'shot' }
  /** From the winner, after the battle: where the ships were. */
  | { fleet: readonly PlacedShip[]; kind: 'fleet' }
  | { kind: 'ready' };

const SHOT_OUTCOMES: readonly ShotOutcome[] = ['hit', 'miss', 'sunk'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCell = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value < BOARD_SIZE * BOARD_SIZE;

/** Checks the shape of a message from another device. Returns null for anything else. */
export function parseBattleMessage(payload: unknown): BattleMessage | null {
  if (!isRecord(payload)) return null;
  switch (payload.kind) {
    case 'fleet': {
      const fleet = parseFleet(payload.fleet);
      return fleet && { fleet, kind: 'fleet' };
    }
    case 'ready':
      return { kind: 'ready' };
    case 'report': {
      const outcome = SHOT_OUTCOMES.find((candidate) => candidate === payload.outcome);
      const ship = payload.ship === null ? null : parseShip(payload.ship);
      if (!outcome || !isCell(payload.cell) || (payload.ship !== null && !ship)) return null;
      return { cell: payload.cell, kind: 'report', outcome, ship };
    }
    case 'shot':
      return isCell(payload.cell) ? { cell: payload.cell, kind: 'shot' } : null;
    default:
      return null;
  }
}

/** One of each ship, none of them overlapping. Also used for the fleet kept on this device. */
export function parseFleet(value: unknown): null | readonly PlacedShip[] {
  if (!Array.isArray(value) || value.length !== FLEET.length) return null;
  const fleet = value.map(parseShip).filter((ship) => ship !== null);
  const cells = fleet.flatMap((ship) => ship.cells);
  return isFleetComplete(fleet) && new Set(cells).size === cells.length ? fleet : null;
}

/** A ship of the fleet, in a straight line and of the right length. */
function parseShip(value: unknown): null | PlacedShip {
  if (!isRecord(value) || !Array.isArray(value.cells)) return null;
  const design = FLEET.find((candidate) => candidate.id === value.id);
  const cells: unknown[] = value.cells;
  const [firstCell] = cells;
  if (!design || !isCell(firstCell)) return null;
  for (const orientation of ['horizontal', 'vertical'] as const) {
    const expected = shipCells(firstCell, design.length, orientation);
    if (
      expected &&
      cells.length === expected.length &&
      expected.every((cell, position) => cells[position] === cell)
    ) {
      return { cells: expected, id: design.id };
    }
  }
  return null;
}
