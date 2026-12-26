import type { Level } from '@/types/game';

export const COLUMNS = 9;
export const VISIBLE_ROWS = 11;
export const CELL_SIZE = 40;
export const FIELD_WIDTH = COLUMNS * CELL_SIZE;
export const FIELD_HEIGHT = VISIBLE_ROWS * CELL_SIZE;

/** How many rows of the field lie behind the hedgehog when the camera is at its furthest. */
export const ROWS_BEHIND = 2;
export const CAR_WIDTH = 1.4;
const FROG_MARGIN = 0.15;

const START_ROW = 0;

/** Things driving or floating along a lane go round a loop that is wider than the field, so they re-enter from the other side. */
const WRAP_MARGIN = 4;
const LOOP_LENGTH = COLUMNS + WRAP_MARGIN * 2;
const GENERATE_AHEAD = 6;
const FIRST_GRASS_ROWS = 5;
const TRUCK_WIDTH = 2.4;
const TRUCK_SHARE = 0.3;
const LOG_MINIMUM_WIDTH = 2;
const LOG_EXTRA_WIDTH = 1.6;
const LOG_GAP = 1.6;
const LOG_EXTRA_GAP = 1;
const ROAD_EXTRA_GAP = 2;
const ROAD_SPEED = 1.4;
const ROAD_EXTRA_SPEED = 1.6;
const RIVER_SPEED = 0.8;
const RIVER_EXTRA_SPEED = 0.9;
const SPEED_GAIN_PER_ROW = 0.02;
const MAX_SPEED_GAIN = 1;

export type Event = 'advanced' | Hazard;
export type Hazard = 'carried' | 'crashed' | 'drowned';

export type HopDirection = 'down' | 'left' | 'right' | 'up';

export interface Lane {
  direction: -1 | 1;
  kind: LaneKind;
  movers: Mover[];
  row: number;
  /** Columns per second. */
  speed: number;
}

export type LaneKind = 'grass' | 'river' | 'road';

/** A vehicle or a log. `x` is its left edge, in columns. */
export interface Mover {
  width: number;
  x: number;
}

export interface Play {
  /** The lowest row on the screen. It only ever moves forward. */
  cameraRow: number;
  /** The furthest row the hedgehog has reached. This is the score. */
  furthestRow: number;
  hedgehogRow: number;
  /** Left edge of the hedgehog, in columns. It is a whole number except while the hedgehog rides a log. */
  hedgehogX: number;
  lanes: Lane[];
  nextRow: number;
  status: 'lost' | 'playing';
  zone: Zone;
}

export interface Rules {
  goal: number;
  riverChance: number;
  /** The smallest gap between two vehicles, in columns. */
  roadGap: number;
  speedScale: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export interface Zone {
  kind: LaneKind;
  remaining: number;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 15, riverChance: 0, roadGap: 3.6, speedScale: 0.85 },
  hard: { goal: 40, riverChance: 0.3, roadGap: 2.5, speedScale: 1.2 },
  medium: { goal: 25, riverChance: 0.2, roadGap: 3, speedScale: 1 },
  veryEasy: { goal: 8, riverChance: 0, roadGap: 4.4, speedScale: 0.7 },
  veryHard: { goal: 55, riverChance: 0.35, roadGap: 2.2, speedScale: 1.35 },
};

export const scoreOf = (play: Play) => play.furthestRow - START_ROW;

const wrap = (position: number) =>
  ((((position + WRAP_MARGIN) % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH) - WRAP_MARGIN;

export const laneAt = (play: Play, row: number): Lane | undefined =>
  play.lanes.find((lane) => lane.row === row);

/** Moves everything along for `seconds`. A log carries the hedgehog with it. */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (play.status !== 'playing') return { events: [], play };

  const lanes = play.lanes.map((lane) =>
    lane.kind === 'grass'
      ? lane
      : {
          ...lane,
          movers: lane.movers.map((mover) => ({
            ...mover,
            x: wrap(mover.x + lane.direction * lane.speed * seconds),
          })),
        }
  );

  const lane = laneAt(play, play.hedgehogRow);

  const hedgehogX =
    lane?.kind === 'river'
      ? play.hedgehogX + lane.direction * lane.speed * seconds
      : play.hedgehogX;

  const moved = resolve({ ...play, hedgehogX, lanes }, []);
  if (moved.play.status === 'lost') return moved;
  const kept = moved.play.lanes.filter((candidate) => candidate.row >= moved.play.cameraRow - 2);

  return { events: [], play: extend({ ...moved.play, lanes: kept }, rules, random) };
}

/** What is wrong with the hedgehog's place, if anything: run over, in the water, or carried off the side by a log. */
export function hazardOf(play: Play): Hazard | null {
  const lane = laneAt(play, play.hedgehogRow);
  if (!lane || lane.kind === 'grass') return null;
  const left = play.hedgehogX + FROG_MARGIN;
  const right = play.hedgehogX + 1 - FROG_MARGIN;

  if (lane.kind === 'road') {
    return lane.movers.some((mover) => mover.x < right && mover.x + mover.width > left)
      ? 'crashed'
      : null;
  }

  if (play.hedgehogX < -0.5 || play.hedgehogX > COLUMNS - 0.5) return 'carried';
  const middle = play.hedgehogX + 0.5;

  return lane.movers.some((mover) => mover.x <= middle && middle <= mover.x + mover.width)
    ? null
    : 'drowned';
}

/** One hop. Hopping forward past the furthest row scores. The hedgehog cannot hop off the field or back off the screen. */
export function hop(play: Play, direction: HopDirection): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  let { hedgehogRow, hedgehogX } = play;
  if (direction === 'up') hedgehogRow++;
  if (direction === 'down') hedgehogRow--;
  if (direction === 'left') hedgehogX = Math.max(0, hedgehogX - 1);
  if (direction === 'right') hedgehogX = Math.min(COLUMNS - 1, hedgehogX + 1);
  if (
    hedgehogRow < play.cameraRow ||
    (hedgehogRow === play.hedgehogRow && hedgehogX === play.hedgehogX)
  )
    return { events: [], play };
  // Only a log carries the hedgehog between whole columns, so on land it settles on the nearest one.
  if (laneAt(play, hedgehogRow)?.kind !== 'river') hedgehogX = Math.round(hedgehogX);
  const events: Event[] = hedgehogRow > play.furthestRow ? ['advanced'] : [];

  const moved: Play = {
    ...play,
    cameraRow: Math.max(play.cameraRow, hedgehogRow - ROWS_BEHIND),
    furthestRow: Math.max(play.furthestRow, hedgehogRow),
    hedgehogRow,
    hedgehogX,
  };

  return resolve(moved, events);
}

export function newPlay(rules: Rules, random: () => number = Math.random): Play {
  return extend(
    {
      cameraRow: START_ROW - ROWS_BEHIND,
      furthestRow: START_ROW,
      hedgehogRow: START_ROW,
      hedgehogX: Math.floor(COLUMNS / 2),
      lanes: [],
      nextRow: START_ROW - ROWS_BEHIND,
      status: 'playing',
      zone: { kind: 'grass', remaining: FIRST_GRASS_ROWS },
    },
    rules,
    random
  );
}

/** Makes lanes ahead of the camera, a stretch of grass, then road or river, then grass again. */
function extend(play: Play, rules: Rules, random: () => number): Play {
  const lanes = [...play.lanes];
  let { nextRow, zone } = play;

  while (nextRow < play.cameraRow + VISIBLE_ROWS + GENERATE_AHEAD) {
    if (zone.remaining === 0) zone = nextZone(zone.kind, rules, random);
    lanes.push(makeLane(nextRow, zone.kind, rules, random));
    zone = { ...zone, remaining: zone.remaining - 1 };
    nextRow++;
  }

  return { ...play, lanes, nextRow, zone };
}

function makeLane(row: number, kind: LaneKind, rules: Rules, random: () => number): Lane {
  const direction = random() < 0.5 ? -1 : 1;
  if (kind === 'grass') return { direction, kind, movers: [], row, speed: 0 };

  const base =
    kind === 'road'
      ? ROAD_SPEED + random() * ROAD_EXTRA_SPEED
      : RIVER_SPEED + random() * RIVER_EXTRA_SPEED;

  const speed =
    base * rules.speedScale * (1 + Math.min(MAX_SPEED_GAIN, Math.max(0, row) * SPEED_GAIN_PER_ROW));

  return { direction, kind, movers: placeMovers(kind, rules, random), row, speed };
}

function nextZone(previous: LaneKind, rules: Rules, random: () => number): Zone {
  if (previous !== 'grass') return { kind: 'grass', remaining: 1 + Math.floor(random() * 2) };
  if (random() < rules.riverChance)
    return { kind: 'river', remaining: 2 + Math.floor(random() * 2) };

  return { kind: 'road', remaining: 1 + Math.floor(random() * 3) };
}

/** Cars and logs are placed one after another round the loop, starting at a random place. */
function placeMovers(kind: 'river' | 'road', rules: Rules, random: () => number): Mover[] {
  const movers: Mover[] = [];
  let used = 0;
  const start = random() * LOOP_LENGTH - WRAP_MARGIN;

  for (;;) {
    const width =
      kind === 'river'
        ? LOG_MINIMUM_WIDTH + random() * LOG_EXTRA_WIDTH
        : random() < TRUCK_SHARE
          ? TRUCK_WIDTH
          : CAR_WIDTH;

    const gap =
      kind === 'river'
        ? LOG_GAP + random() * LOG_EXTRA_GAP
        : rules.roadGap + random() * ROAD_EXTRA_GAP;

    if (used + width + gap > LOOP_LENGTH) break;
    movers.push({ width, x: wrap(start + used) });
    used += width + gap;
  }

  return movers;
}

function resolve(play: Play, events: Event[]): StepResult {
  const hazard = hazardOf(play);
  if (!hazard) return { events, play };

  return { events: [...events, hazard], play: { ...play, status: 'lost' } };
}
