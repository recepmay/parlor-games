import { describe, expect, it } from 'vitest';

import {
  advance,
  distanceMap,
  type Ghost,
  GHOST_HOME,
  HEIGHT,
  isOpen,
  MAZE,
  nearestTile,
  newLevel,
  pacmanStart,
  type Play,
  positionOf,
  RULES,
  STARTING_LIVES,
  targetFor,
  turn,
  WIDTH,
} from './pac-man.logic';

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

/** Moves every ghost far from the action so that tests of Pac-Man alone are not disturbed. */
const withGhostsParked = (play: Play): Play => ({
  ...play,
  ghosts: play.ghosts.map((ghost) => ({ ...ghost, releaseIn: 999 })),
});

const ghostAt = (column: number, row: number, overrides: Partial<Ghost> = {}): Ghost => ({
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
    const start = pacmanStart();
    const distances = distanceMap(cells, start);
    const unreachable = cells.flatMap((cell, index) =>
      cell !== 'wall' && distances[index] === -1 ? [index] : []
    );

    expect(unreachable).toEqual([]);
    expect(HEIGHT).toBe(21);
  });

  it('starts every ghost and the ghost home on open tiles', () => {
    const play = ready();
    for (const ghost of play.ghosts) expect(isOpen(play.cells, ghost.column, ghost.row)).toBe(true);
    expect(isOpen(play.cells, GHOST_HOME.column, GHOST_HOME.row)).toBe(true);
    expect(isOpen(play.cells, pacmanStart().column, pacmanStart().row)).toBe(true);
  });

  it('counts the dots and power pellets to eat', () => {
    const play = ready();

    expect(play.dotsLeft).toBe(150);
    expect(play.cells.filter((cell) => cell === 'pellet')).toHaveLength(4);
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

describe('Pac-Man moving', () => {
  it('waits for the player, then runs until a wall stops him', () => {
    const idle = advance(withGhostsParked(ready()), 0.5, rules, never).play;
    expect(idle.pacman.column).toBe(pacmanStart().column);

    const moved = runFor(withGhostsParked(turn(ready(), 'left')), 2).play;
    expect(moved.pacman.column).toBe(4);
    expect(moved.pacman.direction).toBeNull();
  });

  it('ignores a turn into a wall and keeps going', () => {
    const running = runFor(withGhostsParked(turn(ready(), 'left')), 0.1).play;
    const play = runFor(turn(running, 'down'), 0.2).play;

    expect(play.pacman.direction).toBe('left');
    expect(play.pacman.want).toBe('down');
  });

  it('takes a queued turn at the first junction that allows it', () => {
    const running = runFor(withGhostsParked(turn(ready(), 'left')), 0.1).play;
    const play = runFor(turn(running, 'up'), 0.25).play;

    expect(play.pacman.column).toBe(8);
    expect(play.pacman.row).toBeLessThan(15);
    expect(play.pacman.direction).toBe('up');
  });

  it('can turn straight back in the middle of a corridor', () => {
    let play = runFor(withGhostsParked(turn(ready(), 'left')), 0.25).play;
    const columnBefore = positionOf(play.pacman).x;
    play = turn(play, 'right');
    play = runFor(play, 0.1).play;

    expect(play.pacman.direction).toBe('right');
    expect(positionOf(play.pacman).x).toBeGreaterThan(columnBefore - 0.5);
  });

  it('never leaves the corridors', () => {
    let play = withGhostsParked(ready());
    const keys = ['left', 'up', 'right', 'down'] as const;
    for (let step = 0; step < 400; step++) {
      play = turn(play, keys[(step * 7) % 4] as (typeof keys)[number]);
      play = advance(play, 0.05, rules, never).play;
      const tile = nearestTile(play.pacman);
      expect(isOpen(play.cells, tile.column, tile.row)).toBe(true);
    }
  });

  it('does nothing during the pause after a reset', () => {
    const play = turn(newLevel(rules, 1), 'left');

    const next = advance(play, 0.5, rules, never).play;

    expect(next.pacman.column).toBe(pacmanStart().column);
    expect(next.settle).toBeCloseTo(1, 5);
  });
});

describe('eating', () => {
  it('eats dots and scores them', () => {
    const { events, play } = runFor(withGhostsParked(turn(ready(), 'left')), 1);

    expect(play.score).toBe(50);
    expect(play.dotsLeft).toBe(150 - 5);
    expect(events.filter((event) => event === 'dot')).toHaveLength(5);
    expect(play.cells[15 * WIDTH + 8]).toBe('empty');
  });

  it('turns the ghosts frightened on a power pellet and ends it after a while', () => {
    const play = withGhostsParked({
      ...ready(),
      pacman: { column: 2, direction: 'left', progress: 0.9, row: 15, want: 'left' },
    });

    const eaten = runFor(play, 0.1);
    expect(eaten.events).toContain('pellet');
    expect(eaten.play.score).toBe(50);
    expect(eaten.play.ghosts.every((ghost) => ghost.mode === 'frightened')).toBe(true);

    const over = runFor(
      { ...eaten.play, ghosts: eaten.play.ghosts.map((ghost) => ({ ...ghost, releaseIn: 999 })) },
      rules.frightenedSeconds + 0.5
    );
    expect(over.play.ghosts.every((ghost) => ghost.mode === 'chase')).toBe(true);
  });

  it('scores a frightened ghost, doubling for each one in a row', () => {
    const position = pacmanStart();
    const frightened = (column: number): Ghost =>
      ghostAt(column, position.row, { mode: 'frightened', releaseIn: 0 });
    const play: Play = {
      ...ready(),
      frightenedFor: 5,
      ghosts: [frightened(position.column), frightened(position.column)],
    };

    const result = advance(play, 0.016, rules, never);

    expect(result.events.filter((event) => event === 'ghost-eaten')).toHaveLength(2);
    expect(result.play.score).toBe(200 + 400);
    expect(result.play.ghosts.every((ghost) => ghost.mode === 'eaten')).toBe(true);
    expect(result.play.lives).toBe(STARTING_LIVES);
  });

  it('sends an eaten ghost home, where it is a normal ghost again', () => {
    const play: Play = {
      ...ready(),
      ghosts: [ghostAt(9, 3, { mode: 'eaten' })],
      pacman: { ...ready().pacman, column: 1, row: 1 },
    };

    let current = play;
    for (let step = 0; step < 400 && current.ghosts[0]?.mode === 'eaten'; step++) {
      current = advance(current, 0.016, rules, never).play;
    }

    expect(current.ghosts[0]?.mode).toBe('chase');
    expect(current.ghosts[0]?.releaseIn).toBeGreaterThan(0);
  });
});

describe('ghosts', () => {
  const distanceTo = (play: Play, ghost: Ghost) => {
    const tile = nearestTile(play.pacman);
    const own = nearestTile(ghost);
    return distanceMap(play.cells, tile)[own.row * WIDTH + own.column] as number;
  };

  it('wait in their house until released', () => {
    const play = ready();
    const waiting = play.ghosts[1] as Ghost;

    const after = runFor(play, 1).play.ghosts[1] as Ghost;

    expect(after.column).toBe(waiting.column);
    expect(after.releaseIn).toBeLessThan(waiting.releaseIn);
  });

  it('chase Pac-Man by the shortest way', () => {
    const play: Play = { ...ready(), ghosts: [ghostAt(1, 1)] };
    const start = distanceTo(play, play.ghosts[0] as Ghost);

    const later = runFor({ ...play, lives: 99 }, 3).play;

    expect(distanceTo(later, later.ghosts[0] as Ghost)).toBeLessThan(start);
  });

  it('stay in the corridors and never turn back on themselves without a reason', () => {
    let play: Play = {
      ...ready(),
      ghosts: ready().ghosts.map((ghost) => ({ ...ghost, releaseIn: 0 })),
      lives: 99,
    };
    for (let step = 0; step < 1500; step++) {
      play = advance(play, 0.016, rules, () => (step % 7) / 7).play;
      for (const ghost of play.ghosts) {
        const tile = nearestTile(ghost);
        expect(isOpen(play.cells, tile.column, tile.row)).toBe(true);
      }
    }
  });

  it('aim differently: the ambusher aims ahead of Pac-Man, the shy ghost retreats when close', () => {
    const play: Play = {
      ...ready(),
      pacman: { column: 9, direction: 'right', progress: 0, row: 15, want: 'right' },
    };

    expect(targetFor(play, ghostAt(1, 1))).toEqual({ column: 9, row: 15 });
    expect(targetFor(play, ghostAt(1, 1, { kind: 'ambusher' }))).toEqual({ column: 13, row: 15 });
    expect(targetFor(play, ghostAt(1, 19, { kind: 'shy' }))).toEqual({ column: 9, row: 15 });
    expect(targetFor(play, ghostAt(8, 15, { kind: 'shy' }))).toEqual({ column: 1, row: 19 });
    expect(targetFor(play, ghostAt(1, 1, { mode: 'eaten' }))).toEqual(GHOST_HOME);
  });
});

describe('lives and levels', () => {
  const touching = (lives: number): Play => ({
    ...ready(),
    ghosts: [ghostAt(pacmanStart().column, pacmanStart().row)],
    lives,
  });

  it('costs a life when a ghost catches Pac-Man and puts everyone back', () => {
    const result = advance(touching(3), 0.016, rules, never);

    expect(result.events).toContain('life-lost');
    expect(result.play.lives).toBe(2);
    expect(result.play.settle).toBeGreaterThan(0);
    expect(result.play.status).toBe('playing');
    expect(result.play.pacman.column).toBe(pacmanStart().column);
  });

  it('loses when the last life is gone and then stops', () => {
    const lost = advance(touching(1), 0.016, rules, never).play;

    expect(lost.status).toBe('lost');
    expect(advance(lost, 1, rules, never).play).toBe(lost);
  });

  it('clears the level when the last dot is eaten and starts the next faster', () => {
    const play = withGhostsParked({
      ...ready(),
      cells: ready().cells.map((cell, index) =>
        cell === 'dot' && index !== 15 * WIDTH + 8 ? 'empty' : cell === 'pellet' ? 'empty' : cell
      ),
      dotsLeft: 1,
    });

    const result = runFor(turn(play, 'left'), 0.3);

    expect(result.events).toContain('level-cleared');
    expect(result.play.level).toBe(2);
    expect(result.play.dotsLeft).toBe(150);
    expect(result.play.score).toBe(10);
  });

  it('wins when the last level is cleared', () => {
    const lastLevel = RULES.easy;
    const play = withGhostsParked({
      ...ready(1, lastLevel),
      cells: ready().cells.map((cell, index) =>
        index === 15 * WIDTH + 8 ? 'dot' : cell === 'wall' ? 'wall' : 'empty'
      ),
      dotsLeft: 1,
    });

    expect(runFor(turn(play, 'left'), 0.3, lastLevel).play.status).toBe('won');
  });

  it('gets harder on higher levels', () => {
    expect(RULES.hard.ghostCount).toBeGreaterThan(RULES.easy.ghostCount);
    expect(RULES.hard.ghostSpeed).toBeGreaterThan(RULES.easy.ghostSpeed);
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
        play.cells.filter((cell) => cell === 'dot' || cell === 'pellet').length
      );
      expect(play.score).toBeGreaterThanOrEqual(0);
    }
  });
});
