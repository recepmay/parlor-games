import { describe, expect, it } from 'vitest';

import {
  advance,
  COLUMN_WIDTH,
  columnOfKey,
  COLUMNS,
  FIELD_HEIGHT,
  lowestOpenRow,
  newPlay,
  type Play,
  ROW_HEIGHT,
  RULES,
  speedOf,
  tapAt,
  tapColumn,
} from './piano-tiles.logic';

const rules = RULES.medium;
const columnsInOrder = [0, 1, 2, 3];
let next = 0;
const cycling = () => columnsInOrder[next++ % COLUMNS]! / COLUMNS + 0.01;

const startingPlay = (): Play => {
  next = 0;
  return newPlay(cycling);
};

/** A play with rows at fixed positions, lowest first. */
const withRows = (columns: number[], lowestTop: number): Play => ({
  failure: null,
  rows: columns.map((column, index) => ({
    column,
    tapped: false,
    y: lowestTop - index * ROW_HEIGHT,
  })),
  score: 0,
  status: 'playing',
});

const centerOf = (column: number) => column * COLUMN_WIDTH + COLUMN_WIDTH / 2;

describe('the field', () => {
  it('starts with rows filling the field from top to bottom of the screen', () => {
    const play = startingPlay();
    const lowest = play.rows[0]!;
    const highest = play.rows[play.rows.length - 1]!;

    expect(lowest.y + ROW_HEIGHT).toBeLessThan(FIELD_HEIGHT);
    expect(highest.y).toBeLessThanOrEqual(0);
    expect(play.rows.every((row) => row.column >= 0 && row.column < COLUMNS)).toBe(true);
  });

  it('keeps adding rows above as the field scrolls and drops tapped rows that leave', () => {
    let play = startingPlay();
    for (let step = 0; step < 100; step++) {
      const open = lowestOpenRow(play);
      if (open && open.y + ROW_HEIGHT / 2 > 0) play = tapColumn(play, open.column).play;
      play = advance(play, 0.05, rules, cycling).play;
    }

    expect(play.status).toBe('playing');
    expect(play.rows.length).toBeLessThan(10);
    expect(Math.max(...play.rows.map((row) => row.y))).toBeLessThan(FIELD_HEIGHT);
    expect(Math.min(...play.rows.map((row) => row.y))).toBeLessThanOrEqual(0);
  });
});

describe('tapping', () => {
  it('scores a tap on a black tile once', () => {
    const play = withRows([2, 0], 200);

    const first = tapAt(play, centerOf(2), 250);
    const again = tapAt(first.play, centerOf(2), 250);

    expect(first.events).toEqual(['tap']);
    expect(first.play.score).toBe(1);
    expect(first.play.rows[0]?.tapped).toBe(true);
    expect(again.events).toEqual([]);
    expect(again.play.score).toBe(1);
  });

  it('ends the game when a white tile is tapped', () => {
    const result = tapAt(withRows([2, 0], 200), centerOf(1), 250);

    expect(result.events).toEqual(['wrong']);
    expect(result.play.status).toBe('lost');
    expect(result.play.failure).toEqual({ column: 1, kind: 'wrong', y: 200 });
    expect(result.play.score).toBe(0);
  });

  it('can tap a black tile higher up before the lower one', () => {
    const result = tapAt(withRows([2, 0], 200), centerOf(0), 100);

    expect(result.events).toEqual(['tap']);
    expect(result.play.rows[1]?.tapped).toBe(true);
  });

  it('ignores taps outside the rows and after the game is over', () => {
    const play = withRows([2], 200);

    expect(tapAt(play, centerOf(2), 400).events).toEqual([]);
    const over = tapAt(play, centerOf(0), 250).play;
    expect(tapAt(over, centerOf(2), 250).play).toBe(over);
    expect(tapColumn(over, 2).play).toBe(over);
  });

  it('keeps a tap at the very edge inside the field', () => {
    expect(tapAt(withRows([3], 200), FIELD_HEIGHT, 250).events).toEqual(['tap']);
    expect(tapAt(withRows([0], 200), -4, 250).events).toEqual(['tap']);
  });
});

describe('keys', () => {
  it('maps the home-row keys and the digits to columns', () => {
    expect(['d', 'f', 'j', 'k'].map(columnOfKey)).toEqual([0, 1, 2, 3]);
    expect(['D', '1', '4'].map(columnOfKey)).toEqual([0, 0, 3]);
    expect(columnOfKey('x')).toBeNull();
    expect(columnOfKey('5')).toBeNull();
  });

  it('does not tap a tile that has not scrolled into view yet', () => {
    const play = withRows([1], -ROW_HEIGHT - 10);

    expect(lowestOpenRow(play)).toBeUndefined();
    expect(tapColumn(play, 1).events).toEqual([]);
    expect(tapColumn(play, 0).play.status).toBe('playing');
  });

  it('taps the lowest black tile that is still waiting', () => {
    const play = withRows([1, 3], 200);

    const hit = tapColumn(play, 1);
    expect(hit.events).toEqual(['tap']);
    expect(lowestOpenRow(hit.play)?.column).toBe(3);

    expect(tapColumn(hit.play, 0).events).toEqual(['wrong']);
  });
});

describe('missing', () => {
  it('ends the game when a black tile reaches the bottom untapped', () => {
    const play = withRows([2], FIELD_HEIGHT - ROW_HEIGHT - 2);

    const result = advance(play, 0.1, rules, cycling);

    expect(result.events).toEqual(['missed']);
    expect(result.play.status).toBe('lost');
    expect(result.play.failure?.kind).toBe('missed');
    expect(result.play.failure?.column).toBe(2);
  });

  it('does not count a tapped tile as missed', () => {
    const tapped = tapColumn(withRows([2], FIELD_HEIGHT - ROW_HEIGHT - 2), 2).play;

    expect(advance(tapped, 0.5, rules, cycling).play.status).toBe('playing');
  });

  it('stops scrolling once the game is over', () => {
    const over = tapAt(withRows([2], 200), centerOf(0), 250).play;

    expect(advance(over, 1, rules, cycling).play).toBe(over);
  });
});

describe('speed', () => {
  it('rises with every tile up to a limit', () => {
    expect(speedOf(rules, 10)).toBeGreaterThan(speedOf(rules, 0));
    expect(speedOf(rules, 10000)).toBe(rules.startSpeed + 260);
  });

  it('scrolls by speed times time', () => {
    const play = withRows([2, 0], 100);

    const moved = advance(play, 0.5, rules, cycling).play;

    expect(moved.rows[0]?.y).toBeCloseTo(100 + rules.startSpeed * 0.5, 5);
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.startSpeed).toBeGreaterThan(RULES.easy.startSpeed);
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
  });
});
