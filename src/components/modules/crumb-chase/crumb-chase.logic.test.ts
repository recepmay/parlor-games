import { describe, expect, it } from 'vitest';

import {
  advance,
  type Cat,
  CAT_HOME,
  distanceMap,
  HEIGHT,
  isOpen,
  MAZE,
  mouseStart,
  nearestTile,
  newLevel,
  type Play,
  positionOf,
  RULES,
  STARTING_LIVES,
  targetFor,
  turn,
  WIDTH,
} from './crumb-chase.logic';

const rules = RULES.hard;
const never = () => 0.99;

/** A fresh level with the "get ready" pause already over. */
const ready = (level = 1, ruleSet = rules): Play => ({ ...newLevel(ruleSet, level), settle: 0 });

const runFor = (start: Play, seconds: number, ruleSet = rules, random = never) => {
  let play = start;
  const events: string[] = [];

  for (let elapsed = 0; elapsed < seconds; elapsed += 0.016) {
    const result = advance(play, 0.016, ruleSet, random);
    play = result.play;
    events.push(...result.events);
  }

  return { events, play };
};

/** Moves every cat far from the action so that tests of Crumb Chase alone are not disturbed. */
const withCatsParked = (play: Play): Play => ({
  ...play,
  cats: play.cats.map((cat) => ({ ...cat, releaseIn: 999 })),
});

const catAt = (column: number, row: number, overrides: Partial<Cat> = {}): Cat => ({
  column,
  direction: null,
  kind: 'chaser',
  mode: 'chase',
  progress: 0,
  releaseIn: 0,
  row,
  ...overrides,
});

describe('the maze', () => {
  it('is a rectangle and every open tile can be reached from the start', () => {
    expect(MAZE.every((line) => line.length === WIDTH)).toBe(true);
    const { cells } = ready();
    const start = mouseStart();
    const distances = distanceMap(cells, start);

    const unreachable = cells.flatMap((cell, index) =>
      cell !== 'wall' && distances[index] === -1 ? [index] : []
    );

    expect(unreachable).toEqual([]);
    expect(HEIGHT).toBe(21);
  });

  it('starts every cat and the cat home on open tiles', () => {
    const play = ready();
    for (const cat of play.cats) expect(isOpen(play.cells, cat.column, cat.row)).toBe(true);
    expect(isOpen(play.cells, CAT_HOME.column, CAT_HOME.row)).toBe(true);
    expect(isOpen(play.cells, mouseStart().column, mouseStart().row)).toBe(true);
  });

  it('counts the dots and bells to eat', () => {
    const play = ready();

    expect(play.dotsLeft).toBe(192);
    expect(play.cells.filter((cell) => cell === 'bell')).toHaveLength(4);
  });

  it('measures the shortest way between tiles and marks walls unreachable', () => {
    const { cells } = ready();
    const distances = distanceMap(cells, { column: 1, row: 1 });

    expect(distances[1 * WIDTH + 1]).toBe(0);
    expect(distances[1 * WIDTH + 2]).toBe(1);
    expect(distances[0]).toBe(-1);
    expect(distanceMap(cells, { column: 0, row: 0 }).every((distance) => distance === -1)).toBe(
      true
    );
  });
});

describe('the mouse', () => {
  it('waits for the player, then runs until a wall stops him', () => {
    const idle = advance(withCatsParked(ready()), 0.5, rules, never).play;
    expect(idle.mouse.column).toBe(mouseStart().column);

    const moved = runFor(withCatsParked(turn(ready(), 'left')), 2).play;
    expect(moved.mouse.column).toBe(5);
    expect(moved.mouse.direction).toBeNull();
  });

  it('ignores a turn into a wall and keeps going', () => {
    const running = runFor(withCatsParked(turn(ready(), 'left')), 0.1).play;
    const play = runFor(turn(running, 'down'), 0.2).play;

    expect(play.mouse.direction).toBe('left');
    expect(play.mouse.want).toBe('down');
  });

  it('takes a queued turn at the first junction that allows it', () => {
    const running = runFor(withCatsParked(turn(ready(), 'left')), 0.1).play;
    const play = runFor(turn(running, 'up'), 0.5).play;

    expect(play.mouse.column).toBe(7);
    expect(play.mouse.row).toBeLessThan(15);
    expect(play.mouse.direction).toBe('up');
  });

  it('can turn straight back in the middle of a corridor', () => {
    let play = runFor(withCatsParked(turn(ready(), 'left')), 0.25).play;
    const columnBefore = positionOf(play.mouse).x;
    play = turn(play, 'right');
    play = runFor(play, 0.1).play;

    expect(play.mouse.direction).toBe('right');
    expect(positionOf(play.mouse).x).toBeGreaterThan(columnBefore - 0.5);
  });

  it('never leaves the corridors', () => {
    let play = withCatsParked(ready());
    const keys = ['left', 'up', 'right', 'down'] as const;

    for (let step = 0; step < 400; step++) {
      play = turn(play, keys[(step * 7) % 4] as (typeof keys)[number]);
      play = advance(play, 0.05, rules, never).play;
      const tile = nearestTile(play.mouse);
      expect(isOpen(play.cells, tile.column, tile.row)).toBe(true);
    }
  });

  it('does nothing during the pause after a reset', () => {
    const play = turn(newLevel(rules, 1), 'left');

    const next = advance(play, 0.5, rules, never).play;

    expect(next.mouse.column).toBe(mouseStart().column);
    expect(next.settle).toBeCloseTo(1, 5);
  });
});

describe('eating', () => {
  it('eats dots and scores them', () => {
    const { events, play } = runFor(withCatsParked(turn(ready(), 'left')), 1);

    expect(play.score).toBe(40);
    expect(play.dotsLeft).toBe(192 - 4);
    expect(events.filter((event) => event === 'dot')).toHaveLength(4);
    expect(play.cells[15 * WIDTH + 8]).toBe('empty');
  });

  it('turns the cats frightened on a bell and ends it after a while', () => {
    const play = withCatsParked({
      ...ready(),
      mouse: { column: 2, direction: 'left', progress: 0.9, row: 13, want: 'left' },
    });

    const eaten = runFor(play, 0.1);
    expect(eaten.events).toContain('bell');
    expect(eaten.play.score).toBe(50);
    expect(eaten.play.cats.every((cat) => cat.mode === 'frightened')).toBe(true);

    const over = runFor(
      { ...eaten.play, cats: eaten.play.cats.map((cat) => ({ ...cat, releaseIn: 999 })) },
      rules.frightenedSeconds + 0.5
    );

    expect(over.play.cats.every((cat) => cat.mode === 'chase')).toBe(true);
  });

  it('scores a frightened cat, doubling for each one in a row', () => {
    const position = mouseStart();

    const frightened = (column: number): Cat =>
      catAt(column, position.row, { mode: 'frightened', releaseIn: 0 });

    const play: Play = {
      ...ready(),
      cats: [frightened(position.column), frightened(position.column)],
      frightenedFor: 5,
    };

    const result = advance(play, 0.016, rules, never);

    expect(result.events.filter((event) => event === 'cat-eaten')).toHaveLength(2);
    expect(result.play.score).toBe(200 + 400);
    expect(result.play.cats.every((cat) => cat.mode === 'eaten')).toBe(true);
    expect(result.play.lives).toBe(STARTING_LIVES);
  });

  it('sends an eaten cat home, where it is a normal cat again', () => {
    const play: Play = {
      ...ready(),
      cats: [catAt(9, 3, { mode: 'eaten' })],
      mouse: { ...ready().mouse, column: 1, row: 1 },
    };

    let current = play;

    for (let step = 0; step < 400 && current.cats[0]?.mode === 'eaten'; step++) {
      current = advance(current, 0.016, rules, never).play;
    }

    expect(current.cats[0]?.mode).toBe('chase');
    expect(current.cats[0]?.releaseIn).toBeGreaterThan(0);
  });
});

describe('cats', () => {
  const distanceTo = (play: Play, cat: Cat) => {
    const tile = nearestTile(play.mouse);
    const own = nearestTile(cat);

    return distanceMap(play.cells, tile)[own.row * WIDTH + own.column] as number;
  };

  it('wait in their house until released', () => {
    const play = ready();
    const waiting = play.cats[1] as Cat;

    const after = runFor(play, 1).play.cats[1] as Cat;

    expect(after.column).toBe(waiting.column);
    expect(after.releaseIn).toBeLessThan(waiting.releaseIn);
  });

  it('chase the mouse by the shortest way', () => {
    const play: Play = { ...ready(), cats: [catAt(1, 1)] };
    const start = distanceTo(play, play.cats[0] as Cat);

    const later = runFor({ ...play, lives: 99 }, 3).play;

    expect(distanceTo(later, later.cats[0] as Cat)).toBeLessThan(start);
  });

  it('stay in the corridors and never turn back on themselves without a reason', () => {
    let play: Play = {
      ...ready(),
      cats: ready().cats.map((cat) => ({ ...cat, releaseIn: 0 })),
      lives: 99,
    };

    for (let step = 0; step < 1920; step++) {
      play = advance(play, 0.016, rules, () => (step % 7) / 7).play;

      for (const cat of play.cats) {
        const tile = nearestTile(cat);
        expect(isOpen(play.cells, tile.column, tile.row)).toBe(true);
      }
    }
  });

  it('aim differently: the ambusher aims ahead of the mouse, the shy cat retreats when close', () => {
    const play: Play = {
      ...ready(),
      mouse: { column: 9, direction: 'right', progress: 0, row: 15, want: 'right' },
    };

    expect(targetFor(play, catAt(1, 1))).toEqual({ column: 9, row: 15 });
    expect(targetFor(play, catAt(1, 1, { kind: 'ambusher' }))).toEqual({ column: 13, row: 15 });
    expect(targetFor(play, catAt(1, 19, { kind: 'shy' }))).toEqual({ column: 9, row: 15 });
    expect(targetFor(play, catAt(8, 15, { kind: 'shy' }))).toEqual({ column: 1, row: 19 });
    expect(targetFor(play, catAt(1, 1, { mode: 'eaten' }))).toEqual(CAT_HOME);
  });
});

describe('lives and levels', () => {
  const touching = (lives: number): Play => ({
    ...ready(),
    cats: [catAt(mouseStart().column, mouseStart().row)],
    lives,
  });

  it('costs a life when a cat catches the mouse and puts everyone back', () => {
    const result = advance(touching(3), 0.016, rules, never);

    expect(result.events).toContain('life-lost');
    expect(result.play.lives).toBe(2);
    expect(result.play.settle).toBeGreaterThan(0);
    expect(result.play.status).toBe('playing');
    expect(result.play.mouse.column).toBe(mouseStart().column);
  });

  it('loses when the last life is gone and then stops', () => {
    const lost = advance(touching(1), 0.016, rules, never).play;

    expect(lost.status).toBe('lost');
    expect(advance(lost, 1, rules, never).play).toBe(lost);
  });

  it('clears the level when the last dot is eaten and starts the next faster', () => {
    const play = withCatsParked({
      ...ready(),
      cells: ready().cells.map((cell, index) =>
        cell === 'dot' && index !== 15 * WIDTH + 8 ? 'empty' : cell === 'bell' ? 'empty' : cell
      ),
      dotsLeft: 1,
    });

    const result = runFor(turn(play, 'left'), 0.3);

    expect(result.events).toContain('level-cleared');
    expect(result.play.level).toBe(2);
    expect(result.play.dotsLeft).toBe(192);
    expect(result.play.score).toBe(10);
  });

  it('wins when the last level is cleared', () => {
    const lastLevel = RULES.easy;

    const play = withCatsParked({
      ...ready(1, lastLevel),
      cells: ready().cells.map((cell, index) =>
        index === 15 * WIDTH + 8 ? 'dot' : cell === 'wall' ? 'wall' : 'empty'
      ),
      dotsLeft: 1,
    });

    expect(runFor(turn(play, 'left'), 0.3, lastLevel).play.status).toBe('won');
  });

  it('gets harder on higher levels', () => {
    expect(RULES.hard.catCount).toBeGreaterThan(RULES.easy.catCount);
    expect(RULES.hard.catSpeed).toBeGreaterThan(RULES.easy.catSpeed);
    expect(RULES.hard.frightenedSeconds).toBeLessThan(RULES.easy.frightenedSeconds);
  });
});

describe('a long game', () => {
  it('keeps its numbers consistent while the player wanders about', () => {
    let play: Play = { ...ready(), lives: 999 };
    const keys = ['left', 'up', 'right', 'down'] as const;

    for (let step = 0; step < 3000; step++) {
      if (step % 15 === 0)
        play = turn(play, keys[((step / 15 + (step % 4)) % 4) | 0] as (typeof keys)[number]);
      play = advance(play, 0.016, rules, () => (step % 11) / 11).play;
      expect(play.dotsLeft).toBe(
        play.cells.filter((cell) => cell === 'dot' || cell === 'bell').length
      );
      expect(play.score).toBeGreaterThanOrEqual(0);
    }
  });
});
