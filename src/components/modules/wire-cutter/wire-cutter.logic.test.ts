import { describe, expect, it } from 'vitest';

import {
  BASE_POINTS,
  candidates,
  type Clue,
  COLOURS,
  createGame,
  cutWire,
  type DefuseState,
  generatePuzzle,
  isWon,
  MAXIMUM_MISTAKES,
  MINIMUM_POINTS,
  MISTAKE_PENALTY_SECONDS,
  nextPuzzle,
  POINTS_PER_SECOND_LEFT,
  PUZZLES_PER_GAME,
  PUZZLES_TO_WIN,
  RULES,
  satisfies,
  tick,
  trueCluesFor,
  type Wire,
} from './wire-cutter.logic';

const SEED = 4711;

const wiresFrom = (...spec: string[]): Wire[] =>
  spec.map((entry) => {
    const [colour, pattern] = entry.split(':');

    return { colour: colour as Wire['colour'], pattern: (pattern ?? 'solid') as Wire['pattern'] };
  });

const wrongWire = (state: DefuseState) =>
  state.puzzle.wires.findIndex(
    (_, position) => position !== state.puzzle.answer && !state.cut.includes(position)
  );

describe('clues', () => {
  const wires = wiresFrom('red', 'blue:striped', 'red', 'green', 'blue');

  it('check the colour and the pattern', () => {
    expect(satisfies({ colour: 'red', kind: 'colour' }, wires, 0)).toBe(true);
    expect(satisfies({ colour: 'red', kind: 'notColour' }, wires, 0)).toBe(false);
    expect(satisfies({ kind: 'pattern', pattern: 'striped' }, wires, 1)).toBe(true);
    expect(satisfies({ kind: 'pattern', pattern: 'striped' }, wires, 0)).toBe(false);
  });

  it('check the position', () => {
    expect(satisfies({ kind: 'first' }, wires, 0)).toBe(true);
    expect(satisfies({ kind: 'last' }, wires, 4)).toBe(true);
    expect(satisfies({ kind: 'last' }, wires, 3)).toBe(false);
    expect(satisfies({ kind: 'position', position: 2 }, wires, 2)).toBe(true);
  });

  it('check the neighbours and the sides', () => {
    expect(satisfies({ colour: 'blue', kind: 'adjacentTo' }, wires, 0)).toBe(true);
    expect(satisfies({ colour: 'green', kind: 'adjacentTo' }, wires, 0)).toBe(false);
    expect(satisfies({ colour: 'green', kind: 'leftOf' }, wires, 2)).toBe(true);
    expect(satisfies({ colour: 'green', kind: 'leftOf' }, wires, 4)).toBe(false);
    expect(satisfies({ colour: 'blue', kind: 'rightOf' }, wires, 2)).toBe(true);
    expect(satisfies({ colour: 'blue', kind: 'rightOf' }, wires, 0)).toBe(false);
  });

  it('check whether the colour is the only one of its kind', () => {
    expect(satisfies({ kind: 'onlyOfColour' }, wires, 3)).toBe(true);
    expect(satisfies({ kind: 'onlyOfColour' }, wires, 0)).toBe(false);
  });

  it('are listed only when they are true of the wire', () => {
    for (let position = 0; position < wires.length; position++) {
      for (const clue of trueCluesFor(wires, position)) {
        expect(satisfies(clue, wires, position)).toBe(true);
      }
    }
  });
});

describe('generating a puzzle', () => {
  it('always gives exactly one wire that satisfies every clue, and it is the answer', () => {
    for (const wireCount of [4, 5, 6]) {
      for (let seed = 1; seed <= 150; seed++) {
        const { puzzle } = generatePuzzle(wireCount, seed * 7919);

        expect(puzzle.wires).toHaveLength(wireCount);
        expect(candidates(puzzle.wires, puzzle.clues)).toEqual([puzzle.answer]);
      }
    }
  });

  it('makes every clue true of the answer', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { puzzle } = generatePuzzle(5, seed * 104729);

      for (const clue of puzzle.clues)
        expect(satisfies(clue, puzzle.wires, puzzle.answer)).toBe(true);
    }
  });

  it('gives at least two clues, and never a bare position', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { puzzle } = generatePuzzle(6, seed * 31);

      expect(puzzle.clues.length).toBeGreaterThanOrEqual(2);
      expect(puzzle.clues.some((clue) => clue.kind === 'position')).toBe(false);
    }
  });

  it('only uses the known colours', () => {
    const { puzzle } = generatePuzzle(6, SEED);

    for (const wire of puzzle.wires) expect(COLOURS).toContain(wire.colour);
  });

  it('is deterministic for a seed, and varies between seeds', () => {
    expect(generatePuzzle(5, SEED)).toEqual(generatePuzzle(5, SEED));
    const kinds = new Set<string>();

    for (let seed = 1; seed <= 80; seed++) {
      for (const clue of generatePuzzle(5, seed * 13).puzzle.clues) kinds.add(clue.kind);
    }

    expect(kinds.size).toBeGreaterThanOrEqual(6);
  });

  it('gives harder levels more wires and less time', () => {
    expect(RULES.easy.wireCount).toBeLessThan(RULES.medium.wireCount);
    expect(RULES.medium.wireCount).toBeLessThan(RULES.hard.wireCount);
    expect(RULES.easy.seconds).toBeGreaterThan(RULES.hard.seconds);
  });
});

describe('cutting wires', () => {
  const start = () => createGame('medium', SEED);

  it('defuses the bomb with the right wire and scores for the time left', () => {
    const state = start();
    const defused = cutWire(state, state.puzzle.answer);

    expect(defused.status).toBe('defused');
    expect(defused.defused).toBe(1);
    expect(defused.score).toBe(BASE_POINTS + state.secondsLeft * POINTS_PER_SECOND_LEFT);
  });

  it('costs time and a mistake for a wrong wire', () => {
    const state = start();
    const after = cutWire(state, wrongWire(state));

    expect(after.mistakes).toBe(1);
    expect(after.secondsLeft).toBe(state.secondsLeft - MISTAKE_PENALTY_SECONDS);
    expect(after.status).toBe('playing');
  });

  it('scores less after mistakes, but never below the minimum', () => {
    let state = start();
    state = cutWire(state, wrongWire(state));
    const clean = cutWire(start(), start().puzzle.answer).score;
    const withMistake = cutWire(state, state.puzzle.answer).score;

    expect(withMistake).toBeLessThan(clean);
    expect(withMistake).toBeGreaterThanOrEqual(MINIMUM_POINTS);
  });

  it('explodes after too many mistakes', () => {
    let state = start();
    for (let mistake = 0; mistake < MAXIMUM_MISTAKES; mistake++)
      state = cutWire(state, wrongWire(state));

    expect(state.status).toBe('exploded');
  });

  it('cannot cut the same wire twice, or after the end', () => {
    const state = start();
    const once = cutWire(state, wrongWire(state));
    expect(cutWire(once, once.cut[0] as number)).toBe(once);

    const defused = cutWire(state, state.puzzle.answer);
    expect(cutWire(defused, wrongWire(defused))).toBe(defused);
    expect(cutWire(state, 99)).toBe(state);
  });
});

describe('the countdown', () => {
  it('loses a second at a time and explodes at zero', () => {
    let state = createGame('hard', SEED);
    const seconds = state.secondsLeft;
    state = tick(state);
    expect(state.secondsLeft).toBe(seconds - 1);

    for (let second = 0; second < seconds; second++) state = tick(state);
    expect(state.status).toBe('exploded');
    expect(state.secondsLeft).toBe(0);
    expect(tick(state)).toBe(state);
  });

  it('explodes when a penalty uses up the time that was left', () => {
    let state: DefuseState = { ...createGame('easy', SEED), secondsLeft: 3 };
    state = cutWire(state, wrongWire(state));

    expect(state.status).toBe('exploded');
    expect(state.secondsLeft).toBe(0);
  });
});

describe('the whole game', () => {
  it('moves through five bombs, a new one each time, and wins with enough defused', () => {
    let state = createGame('easy', SEED);
    const seen = new Set<string>();

    for (let bomb = 1; bomb <= PUZZLES_PER_GAME; bomb++) {
      expect(state.puzzleNumber).toBe(bomb);
      seen.add(JSON.stringify(state.puzzle.wires));
      state =
        bomb <= PUZZLES_TO_WIN
          ? cutWire(state, state.puzzle.answer)
          : { ...state, status: 'exploded' };
      state = nextPuzzle(state);
    }

    expect(state.status).toBe('finished');
    expect(isWon(state)).toBe(true);
    expect(seen.size).toBe(PUZZLES_PER_GAME);
  });

  it('is lost with too few bombs defused', () => {
    let state = createGame('easy', SEED);
    for (let bomb = 1; bomb <= PUZZLES_PER_GAME; bomb++)
      state = nextPuzzle({ ...state, status: 'exploded' });

    expect(isWon(state)).toBe(false);
  });

  it('only moves on after a bomb has been dealt with', () => {
    const state = createGame('easy', SEED);

    expect(nextPuzzle(state)).toBe(state);
  });
});

describe('clue helpers', () => {
  it('finds no candidates when two clues contradict', () => {
    const wires = wiresFrom('red', 'blue');

    const clues: Clue[] = [
      { colour: 'red', kind: 'colour' },
      { colour: 'blue', kind: 'colour' },
    ];

    expect(candidates(wires, clues)).toEqual([]);
  });
});
