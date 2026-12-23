import { opponentOf, type Player } from '@/libraries/utilities/two-player';

export const BOARD_SIZE = 10;
export const BOARD_CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

export interface ShipDesign {
  id: ShipId;
  length: number;
}

export type ShipId = 'battleship' | 'carrier' | 'cruiser' | 'destroyer' | 'submarine';

/** Every player hides one of each. */
export const FLEET: readonly ShipDesign[] = [
  { id: 'carrier', length: 5 },
  { id: 'battleship', length: 4 },
  { id: 'cruiser', length: 3 },
  { id: 'submarine', length: 3 },
  { id: 'destroyer', length: 2 },
];

export interface BattleshipState {
  fleets: Readonly<Record<Player, readonly PlacedShip[]>>;
  lastShot: null | Shot;
  phase: 'battle' | 'finished' | 'placing';
  /** Who is placing a fleet, while the phase is `placing`. */
  placing: Player;
  /**
   * Hits on a fleet this device cannot see, as told by the device of its owner. Empty when both
   * fleets are known, because then the hits follow from them.
   */
  reportedHits: Readonly<Record<Player, readonly number[]>>;
  /** The cells that have been fired at on each player's board, in order. */
  shotsReceived: Readonly<Record<Player, readonly number[]>>;
  turn: Player;
  winner: null | Player;
}

export type ConfirmResult =
  { ok: false; reason: 'fleetIncomplete' | 'notPlacing' } | { ok: true; state: BattleshipState };

export type Orientation = 'horizontal' | 'vertical';

export interface PlacedShip {
  cells: readonly number[];
  id: ShipId;
}

export type PlacementResult =
  | {
      ok: false;
      reason: 'alreadyPlaced' | 'notPlacing' | 'outOfBounds' | 'overlap' | 'unknownShip';
    }
  | { ok: true; state: BattleshipState };

export type ReportResult =
  | { ok: false; reason: 'alreadyShot' | 'impossible' | 'notInBattle' }
  | { ok: true; state: BattleshipState };

export interface Shot {
  by: Player;
  cell: number;
  outcome: ShotOutcome;
  /** Which ship was sunk, when the outcome is `sunk`. */
  shipId: null | ShipId;
}

export type ShotOutcome = 'hit' | 'miss' | 'sunk';

/** What the owner of a hidden fleet says about a shot at it. A ship is only named once it is sunk. */
export interface ShotReport {
  cell: number;
  outcome: ShotOutcome;
  ship: null | PlacedShip;
}

export type ShotResult =
  | { ok: false; reason: 'alreadyShot' | 'notInBattle' | 'outside' }
  | { ok: true; state: BattleshipState };

export const rowOf = (cell: number) => Math.floor(cell / BOARD_SIZE);
export const columnOf = (cell: number) => cell % BOARD_SIZE;

/** A new game. On two devices each person places only their own fleet, so `placing` can be either. */
export function newGame(placing: Player = 1): BattleshipState {
  return {
    fleets: { 1: [], 2: [] },
    lastShot: null,
    phase: 'placing',
    placing,
    reportedHits: { 1: [], 2: [] },
    shotsReceived: { 1: [], 2: [] },
    turn: 1,
    winner: null,
  };
}

/** The cells a ship would cover from its first cell, or null when it would leave the board. */
export function shipCells(
  startCell: number,
  length: number,
  orientation: Orientation
): null | number[] {
  if (!Number.isInteger(startCell) || startCell < 0 || startCell >= BOARD_SIZE * BOARD_SIZE)
    return null;
  const row = rowOf(startCell);
  const column = columnOf(startCell);
  const lastRow = orientation === 'vertical' ? row + length - 1 : row;
  const lastColumn = orientation === 'horizontal' ? column + length - 1 : column;
  if (lastRow >= BOARD_SIZE || lastColumn >= BOARD_SIZE) return null;
  return Array.from({ length }, (_, step) =>
    orientation === 'horizontal' ? startCell + step : startCell + step * BOARD_SIZE
  );
}

const withFleet = (
  state: BattleshipState,
  player: Player,
  fleet: readonly PlacedShip[]
): BattleshipState => ({
  ...state,
  fleets: { ...state.fleets, [player]: fleet },
});

/** Puts one ship of the fleet on the placing player's board. */
export function placeShip(
  state: BattleshipState,
  shipId: ShipId,
  startCell: number,
  orientation: Orientation
): PlacementResult {
  if (state.phase !== 'placing') return { ok: false, reason: 'notPlacing' };
  const design = FLEET.find((candidate) => candidate.id === shipId);
  if (!design) return { ok: false, reason: 'unknownShip' };
  const fleet = state.fleets[state.placing];
  if (fleet.some((ship) => ship.id === shipId)) return { ok: false, reason: 'alreadyPlaced' };
  const cells = shipCells(startCell, design.length, orientation);
  if (!cells) return { ok: false, reason: 'outOfBounds' };
  const taken = new Set(fleet.flatMap((ship) => ship.cells));
  if (cells.some((cell) => taken.has(cell))) return { ok: false, reason: 'overlap' };
  return { ok: true, state: withFleet(state, state.placing, [...fleet, { cells, id: shipId }]) };
}

/** Takes a ship back off the board so that it can be placed again. */
export function removeShip(state: BattleshipState, shipId: ShipId): BattleshipState {
  if (state.phase !== 'placing') return state;
  return withFleet(
    state,
    state.placing,
    state.fleets[state.placing].filter((ship) => ship.id !== shipId)
  );
}

export const clearFleet = (state: BattleshipState): BattleshipState =>
  state.phase === 'placing' ? withFleet(state, state.placing, []) : state;

/** Places the whole fleet at random for the placing player, replacing what was there. `random` returns a number from 0 up to but not including 1. */
export function placeFleetRandomly(state: BattleshipState, random: () => number): BattleshipState {
  if (state.phase !== 'placing') return state;
  const attempt = (): null | PlacedShip[] => {
    const fleet: PlacedShip[] = [];
    const taken = new Set<number>();
    for (const design of FLEET) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const orientation: Orientation = random() < 0.5 ? 'horizontal' : 'vertical';
        const startCell = Math.floor(random() * BOARD_SIZE * BOARD_SIZE);
        const cells = shipCells(startCell, design.length, orientation);
        if (cells && cells.every((cell) => !taken.has(cell))) {
          cells.forEach((cell) => taken.add(cell));
          fleet.push({ cells, id: design.id });
          placed = true;
        }
      }
      if (!placed) return null;
    }
    return fleet;
  };
  let fleet = attempt();
  while (!fleet) fleet = attempt();
  return withFleet(state, state.placing, fleet);
}

export const isFleetComplete = (fleet: readonly PlacedShip[]) =>
  FLEET.every((design) => fleet.some((ship) => ship.id === design.id));

/** The placing player is happy with their fleet: the next player places theirs, or the battle starts. */
export function confirmFleet(state: BattleshipState): ConfirmResult {
  if (state.phase !== 'placing') return { ok: false, reason: 'notPlacing' };
  if (!isFleetComplete(state.fleets[state.placing]))
    return { ok: false, reason: 'fleetIncomplete' };
  if (state.placing === 1) return { ok: true, state: { ...state, placing: 2 } };
  return { ok: true, state: { ...state, phase: 'battle', turn: 1 } };
}

/** On two devices each person confirms their own fleet, and the battle starts when both have. */
export const beginBattle = (state: BattleshipState): BattleshipState =>
  state.phase === 'placing' ? { ...state, phase: 'battle', turn: 1 } : state;

export function isShipSunk(ship: PlacedShip, shotsReceived: readonly number[]) {
  return ship.cells.every((cell) => shotsReceived.includes(cell));
}

/** Counted from the ships known to be sunk, so that it also works for a fleet that is hidden. */
export const shipsAfloat = (state: BattleshipState, player: Player) =>
  FLEET.length -
  state.fleets[player].filter((ship) => isShipSunk(ship, state.shotsReceived[player])).length;

export type CellMark = 'hit' | 'miss' | 'sunk' | null;

/** The player whose turn it is fires at one cell of the opponent's board. The turn passes afterwards, hit or miss. */
export function fire(state: BattleshipState, cell: number): ShotResult {
  if (state.phase !== 'battle') return { ok: false, reason: 'notInBattle' };
  if (!Number.isInteger(cell) || cell < 0 || cell >= BOARD_SIZE * BOARD_SIZE) {
    return { ok: false, reason: 'outside' };
  }
  const attacker = state.turn;
  const defender = opponentOf(attacker);
  if (state.shotsReceived[defender].includes(cell)) return { ok: false, reason: 'alreadyShot' };

  const shotsReceived = {
    ...state.shotsReceived,
    [defender]: [...state.shotsReceived[defender], cell],
  };
  const struck = state.fleets[defender].find((ship) => ship.cells.includes(cell));
  const sunk = struck && isShipSunk(struck, shotsReceived[defender]) ? struck : null;
  const lastShot: Shot = {
    by: attacker,
    cell,
    outcome: sunk ? 'sunk' : struck ? 'hit' : 'miss',
    shipId: sunk?.id ?? null,
  };
  const fleetDestroyed = state.fleets[defender].every((ship) =>
    isShipSunk(ship, shotsReceived[defender])
  );
  if (fleetDestroyed) {
    return {
      ok: true,
      state: { ...state, lastShot, phase: 'finished', shotsReceived, winner: attacker },
    };
  }
  return { ok: true, state: { ...state, lastShot, shotsReceived, turn: defender } };
}

/** What the shooter can see on the opponent's board: their own shots, and the ships those shots have sunk. Unhit ships stay hidden. */
export function marksOnBoardOf(state: BattleshipState, defender: Player): CellMark[] {
  const marks: CellMark[] = Array<CellMark>(BOARD_SIZE * BOARD_SIZE).fill(null);
  const shots = state.shotsReceived[defender];
  for (const cell of shots) marks[cell] = 'miss';
  for (const cell of state.reportedHits[defender]) marks[cell] = 'hit';
  for (const ship of state.fleets[defender]) {
    for (const cell of ship.cells) {
      if (shots.includes(cell)) marks[cell] = isShipSunk(ship, shots) ? 'sunk' : 'hit';
    }
  }
  return marks;
}

/**
 * Fires at a fleet that is on another device: applies what its owner said about the shot. An answer
 * that contradicts what is already known is refused.
 */
export function receiveReport(state: BattleshipState, report: ShotReport): ReportResult {
  if (state.phase !== 'battle') return { ok: false, reason: 'notInBattle' };
  const { cell, outcome, ship } = report;
  const attacker = state.turn;
  const defender = opponentOf(attacker);
  if (state.shotsReceived[defender].includes(cell)) return { ok: false, reason: 'alreadyShot' };

  const hits =
    outcome === 'miss' ? state.reportedHits[defender] : [...state.reportedHits[defender], cell];
  const isNewShip =
    ship !== null &&
    ship.cells.includes(cell) &&
    ship.cells.every((shipCell) => hits.includes(shipCell)) &&
    !state.fleets[defender].some((known) => known.id === ship.id);
  if (outcome === 'sunk' ? !isNewShip : ship !== null) return { ok: false, reason: 'impossible' };

  const fleet = ship ? [...state.fleets[defender], ship] : state.fleets[defender];
  const isFleetDestroyed = isFleetComplete(fleet);
  return {
    ok: true,
    state: {
      ...state,
      fleets: { ...state.fleets, [defender]: fleet },
      lastShot: { by: attacker, cell, outcome, shipId: ship?.id ?? null },
      phase: isFleetDestroyed ? 'finished' : 'battle',
      reportedHits: { ...state.reportedHits, [defender]: hits },
      shotsReceived: {
        ...state.shotsReceived,
        [defender]: [...state.shotsReceived[defender], cell],
      },
      turn: isFleetDestroyed ? attacker : defender,
      winner: isFleetDestroyed ? attacker : null,
    },
  };
}

/** After the battle the winner shows where their ships were, so the other person can see them too. */
export function revealFleet(
  state: BattleshipState,
  player: Player,
  fleet: readonly PlacedShip[]
): BattleshipState {
  return state.phase === 'finished' ? withFleet(state, player, fleet) : state;
}
