import { describe, expect, it } from 'vitest';

import {
  advance,
  applyGravity,
  type BlockColour,
  BLOCKS_PER_LEVEL,
  cellsOfPair,
  CLEAR_SECONDS,
  COLUMNS,
  emptyGrid,
  fallInterval,
  findGroups,
  type Grid,
  hardDrop,
  levelFor,
  movePair,
  newPlay,
  type Orientation,
  type Pair,
  type Play,
  pointsForClear,
  positionOfCell,
  rotatePair,
  ROWS,
  RULES,
  SPAWN_COLUMN,
} from './falling-colors.logic';

const SEED = 2024;
const rules = RULES.medium;

/** Builds a grid from rows of letters, the bottom row last. `.` is empty. */
function gridFrom(rowsFromBottom: string[]): Grid {
  const grid = emptyGrid();

  const letters: Record<string, BlockColour> = {
    b: 'blue',
    g: 'green',
    p: 'purple',
    r: 'red',
    y: 'yellow',
  };

  rowsFromBottom.forEach((line, index) => {
    [...line].forEach((letter, column) => {
      (grid[ROWS - 1 - index] as (BlockColour | null)[])[column] = letters[letter] ?? null;
    });
  });

  return grid;
}

const withPair = (play: Play, pair: Partial<Pair>): Play => ({
  ...play,
  pair: { ...(play.pair as Pair), ...pair },
});

const emptyPlay = () => ({ ...newPlay(SEED, rules), grid: emptyGrid() });

describe('a new game', () => {
  it('starts with an empty field and a pair entering at the top', () => {
    const play = newPlay(SEED, rules);

    expect(play.status).toBe('playing');
    expect(play.pair?.column).toBe(SPAWN_COLUMN);
    expect(play.grid.flat().every((cell) => cell === null)).toBe(true);
    expect(play.level).toBe(1);
  });

  it('is deterministic for a seed', () => {
    expect(newPlay(SEED, rules)).toEqual(newPlay(SEED, rules));
    expect(newPlay(SEED, rules).next).not.toEqual(newPlay(SEED + 5, rules).next);
  });

  it('uses five colours only on hard', () => {
    expect(RULES.hard.colours).toHaveLength(5);
    expect(RULES.easy.colours).toHaveLength(4);
  });
});

describe('moving the pair', () => {
  it('moves sideways and stops at the walls', () => {
    let play = emptyPlay();
    for (let step = 0; step < 10; step++) play = movePair(play, -1);
    expect(play.pair?.column).toBe(0);
    for (let step = 0; step < 10; step++) play = movePair(play, 1);
    expect(play.pair?.column).toBe(COLUMNS - 1);
  });

  it('cannot move into a block', () => {
    const play = {
      ...withPair(emptyPlay(), { column: 1, orientation: 0, row: ROWS - 1 }),
      grid: gridFrom(['..r']),
    };

    expect(movePair(play, 1).pair?.column).toBe(1);
    expect(movePair(play, -1).pair?.column).toBe(0);
  });

  it('turns clockwise through four orientations and back', () => {
    let play = withPair(emptyPlay(), { column: 2, row: 5 });
    const seen: Orientation[] = [];

    for (let turn = 0; turn < 4; turn++) {
      play = rotatePair(play);
      seen.push((play.pair as Pair).orientation);
    }

    expect(seen).toEqual([1, 2, 3, 0]);
  });

  it('slides away from a wall to turn', () => {
    const play = withPair(emptyPlay(), { column: COLUMNS - 1, orientation: 0, row: 5 });
    const turned = rotatePair(play);

    expect(turned.pair?.orientation).toBe(1);

    for (const cell of cellsOfPair(turned.pair as Pair)) {
      expect(cell.column).toBeLessThan(COLUMNS);
    }
  });

  it('ignores moves while blocks are being cleared', () => {
    const play: Play = { ...emptyPlay(), phase: 'clearing' };

    expect(movePair(play, 1)).toBe(play);
    expect(rotatePair(play)).toBe(play);
  });
});

describe('falling and landing', () => {
  it('falls one row each interval', () => {
    const play = emptyPlay();
    const interval = fallInterval(rules, 1);
    const fallen = advance(play, interval + 0.001, rules, false);

    expect(fallen.pair?.row).toBe((play.pair?.row as number) + 1);
  });

  it('falls faster when soft dropping', () => {
    const play = emptyPlay();
    const slow = advance(play, 0.2, rules, false);
    const fast = advance(play, 0.2, rules, true);

    expect(fast.pair?.row as number).toBeGreaterThan(slow.pair?.row as number);
  });

  it('locks on the floor and brings in the next pair', () => {
    const play = emptyPlay();
    const queued = play.next;
    const landed = hardDrop(play, rules);

    expect(positionOfCell(landed.grid, { column: SPAWN_COLUMN, row: ROWS - 1 })).toBe(
      play.pair?.anchor
    );
    expect(landed.grid[ROWS - 1]?.[SPAWN_COLUMN]).not.toBeNull();
    expect(landed.pair?.anchor).toBe(queued[0]);
    expect(landed.pair?.satellite).toBe(queued[1]);
  });

  it('lets a pair that lies on its side rest on two columns', () => {
    const play = withPair(emptyPlay(), { column: 1, orientation: 1, row: 3 });
    const landed = hardDrop(play, rules);

    expect(landed.grid[ROWS - 1]?.[1]).not.toBeNull();
    expect(landed.grid[ROWS - 1]?.[2]).not.toBeNull();
  });

  it('stacks on blocks that are already there', () => {
    const play = { ...emptyPlay(), grid: gridFrom(['..r']) };
    const landed = hardDrop(withPair(play, { column: 2, orientation: 0, row: 1 }), rules);

    expect(landed.grid[ROWS - 2]?.[2]).not.toBeNull();
  });
});

describe('matching', () => {
  it('finds connected groups of at least three, and only orthogonally', () => {
    const grid = gridFrom(['rrr.', 'b.b.', 'yy.y']);
    const groups = findGroups(grid);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(3);
  });

  it('does not join diagonal blocks', () => {
    expect(findGroups(gridFrom(['r.', '.r', 'r.']))).toHaveLength(0);
  });

  it('finds an L-shaped group', () => {
    expect(findGroups(gridFrom(['rr', 'r.']))[0]).toHaveLength(3);
  });

  it('does not remove a group of two', () => {
    expect(findGroups(gridFrom(['rr', 'bb']))).toHaveLength(0);
  });

  it('lets blocks fall into gaps', () => {
    const settled = applyGravity(gridFrom(['r', '.', 'b', '.', 'g']));
    const column = settled.map((row) => row[0]).filter(Boolean);

    expect(column).toEqual(['green', 'blue', 'red']);
    expect(settled[ROWS - 1]?.[0]).toBe('red');
    expect(settled[ROWS - 2]?.[0]).toBe('blue');
    expect(settled[ROWS - 3]?.[0]).toBe('green');
  });
});

describe('scoring and chains', () => {
  it('scores more for bigger groups and doubles for each link of a chain', () => {
    const three = [
      [
        { column: 0, row: 0 },
        { column: 1, row: 0 },
        { column: 2, row: 0 },
      ],
    ];

    const four = [[...(three[0] as never[]), { column: 3, row: 0 }]];

    expect(pointsForClear(three, 1)).toBe(30);
    expect(pointsForClear(four, 1)).toBe(50);
    expect(pointsForClear(three, 2)).toBe(60);
    expect(pointsForClear(three, 3)).toBe(120);
  });

  it('removes a matched group after the flash, applies gravity and scores', () => {
    // Two reds wait on the floor. A red pair lands beside them and makes a group of four.
    const grid = gridFrom(['rr']);
    let play: Play = {
      ...emptyPlay(),
      grid,
      pair: { anchor: 'red', column: 2, orientation: 2, row: 8, satellite: 'red' },
    };
    play = hardDrop(play, rules);
    expect(play.phase).toBe('clearing');
    expect(play.clearing.length).toBeGreaterThanOrEqual(3);
    expect(play.score).toBeGreaterThan(0);

    play = advance(play, CLEAR_SECONDS + 0.01, rules, false);
    expect(play.phase).toBe('falling');
    expect(play.grid.flat().filter((cell) => cell === 'red')).toHaveLength(0);
    expect(play.removedBlocks).toBeGreaterThanOrEqual(3);
  });

  it('follows a chain when the blocks that fall make a new group', () => {
    // Removing the red row lets the two upper blues drop beside the two on the floor.
    const grid = gridFrom(['bbg', 'rrr', 'bb.']);
    let play: Play = {
      ...emptyPlay(),
      grid,
      pair: { anchor: 'yellow', column: 5, orientation: 0, row: 4, satellite: 'purple' },
    };
    play = hardDrop(play, rules);
    expect(play.chain).toBe(1);
    const firstScore = play.score;

    play = advance(play, CLEAR_SECONDS + 0.01, rules, false);
    expect(play.chain).toBe(2);
    expect(play.phase).toBe('clearing');
    expect(play.score - firstScore).toBeGreaterThan(firstScore);
  });

  it('raises the level and the speed as blocks are removed', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(BLOCKS_PER_LEVEL)).toBe(2);
    expect(fallInterval(rules, 5)).toBeLessThan(fallInterval(rules, 1));
    expect(fallInterval(rules, 500)).toBeGreaterThan(0);
  });

  it('wins when the goal score is reached', () => {
    const grid = gridFrom(['rr']);
    let play: Play = {
      ...emptyPlay(),
      grid,
      pair: { anchor: 'red', column: 2, orientation: 2, row: 8, satellite: 'red' },
      score: rules.goal,
    };
    play = hardDrop(play, rules);
    play = advance(play, CLEAR_SECONDS + 0.01, rules, false);

    expect(play.status).toBe('won');
    expect(advance(play, 1, rules, false)).toBe(play);
  });
});

describe('ending', () => {
  it('is lost when the spawn cells are taken', () => {
    const full = gridFrom(
      Array.from({ length: ROWS }, (_, index) => (index % 2 === 0 ? 'rbrbrb' : 'brbrbr'))
    );

    const play: Play = {
      ...emptyPlay(),
      grid: full,
      pair: { anchor: 'red', column: 5, orientation: 0, row: 4, satellite: 'blue' },
    };

    const landed = hardDrop(play, rules);

    expect(landed.status).toBe('lost');
  });

  it('stops moving anything once the game is over', () => {
    const lost: Play = { ...emptyPlay(), status: 'lost' };

    expect(advance(lost, 1, rules, false)).toBe(lost);
    expect(movePair(lost, 1)).toBe(lost);
    expect(hardDrop(lost, rules)).toBe(lost);
  });
});
