import type { Level } from '@/types/game';

export const COLUMNS = 4;
export const COLUMN_WIDTH = 80;
export const ROW_HEIGHT = 120;
export const FIELD_WIDTH = COLUMNS * COLUMN_WIDTH;
export const FIELD_HEIGHT = 480;

const SPEED_GAIN_PER_TILE = 3.5;
const MAX_SPEED_GAIN = 260;
/** The first row starts this far down: low enough to be near the player, high enough to leave time to react. */
const FIRST_ROW_Y = 120;

export type Event = 'missed' | 'tap' | 'wrong';

export interface Failure {
  column: number;
  kind: 'missed' | 'wrong';
  y: number;
}

export interface Play {
  failure: Failure | null;
  rows: Row[];
  score: number;
  status: 'lost' | 'playing';
}

export interface Row {
  /** The column of the black tile. */
  column: number;
  tapped: boolean;
  /** Top edge of the row. Rows travel down the field. */
  y: number;
}

export interface Rules {
  goal: number;
  startSpeed: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 30, startSpeed: 160 },
  hard: { goal: 80, startSpeed: 250 },
  medium: { goal: 50, startSpeed: 200 },
  veryEasy: { goal: 20, startSpeed: 125 },
  veryHard: { goal: 110, startSpeed: 295 },
};

export const columnOfKey = (key: string): null | number => {
  const column = ['d', 'f', 'j', 'k'].indexOf(key.toLowerCase());
  if (column >= 0) return column;
  const digit = Number(key);
  return Number.isInteger(digit) && digit >= 1 && digit <= COLUMNS ? digit - 1 : null;
};

export const speedOf = (rules: Rules, score: number) =>
  rules.startSpeed + Math.min(MAX_SPEED_GAIN, score * SPEED_GAIN_PER_TILE);

const randomColumn = (random: () => number) => Math.floor(random() * COLUMNS);

export function newPlay(random: () => number = Math.random): Play {
  return { failure: null, rows: fillAbove([], random), score: 0, status: 'playing' };
}

/** Fills the space above the highest row with new rows, so the field never shows a gap. */
function fillAbove(rows: Row[], random: () => number): Row[] {
  const filled = [...rows];
  let top = filled.length > 0 ? (filled[filled.length - 1] as Row).y : FIRST_ROW_Y + ROW_HEIGHT;
  while (top > -ROW_HEIGHT) {
    top -= ROW_HEIGHT;
    filled.push({ column: randomColumn(random), tapped: false, y: top });
  }
  return filled;
}

/** The lowest black tile that has not been tapped yet and is on the screen, at least in part. */
export const lowestOpenRow = (play: Play): Row | undefined =>
  play.rows.find((row) => !row.tapped && row.y + ROW_HEIGHT > 0);

const lost = (play: Play, failure: Failure): Play => ({ ...play, failure, status: 'lost' });

/** Scrolls the field. A black tile that reaches the bottom untapped ends the game. */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  const moved = play.rows.map((row) => ({
    ...row,
    y: row.y + speedOf(rules, play.score) * seconds,
  }));
  const missed = moved.find((row) => !row.tapped && row.y + ROW_HEIGHT >= FIELD_HEIGHT);
  if (missed) {
    return {
      events: ['missed'],
      play: lost({ ...play, rows: moved }, { column: missed.column, kind: 'missed', y: missed.y }),
    };
  }
  const visible = moved.filter((row) => row.y < FIELD_HEIGHT);
  return { events: [], play: { ...play, rows: fillAbove(visible, random) } };
}

/** A tap or click on the field. Any white tile ends the game, and so does any miss of a black one. */
export function tapAt(play: Play, x: number, y: number): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  const column = Math.min(COLUMNS - 1, Math.max(0, Math.floor(x / COLUMN_WIDTH)));
  const row = play.rows.find((candidate) => y >= candidate.y && y < candidate.y + ROW_HEIGHT);
  if (!row) return { events: [], play };
  return tapRow(play, row, column);
}

/** A key press for a column. It always applies to the lowest black tile still waiting. */
export function tapColumn(play: Play, column: number): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  const row = lowestOpenRow(play);
  if (!row) return { events: [], play };
  return tapRow(play, row, column);
}

function tapRow(play: Play, row: Row, column: number): StepResult {
  if (row.column !== column) {
    return {
      events: ['wrong'],
      play: lost(play, { column, kind: 'wrong', y: row.y }),
    };
  }
  if (row.tapped) return { events: [], play };
  return {
    events: ['tap'],
    play: {
      ...play,
      rows: play.rows.map((other) => (other === row ? { ...row, tapped: true } : other)),
      score: play.score + 1,
    },
  };
}
