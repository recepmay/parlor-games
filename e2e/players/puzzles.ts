import { bestColor, COLOR_SYMBOLS } from '@/components/modules/color-flood/color-flood.logic';
import {
  createBoard as createFifteenPuzzle,
  SIZE as FIFTEEN_SIZE,
} from '@/components/modules/fifteen-puzzle/fifteen-puzzle.logic';
import { scoreGuess } from '@/components/modules/hidden-code/hidden-code.logic';
import { solveByLogic } from '@/components/modules/nonogram/nonogram.logic';
import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import type { Table } from '../support/table';

import { trySomething } from './anybody';
import { memoryOf, ONWARDS, type Player } from './player';

const HINT = /^(hint|place a piece)/i;

/** Asks for a hint until the puzzle is solved. The game does the step itself. */
export const askingForHints: Player = {
  patience: 120,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    if (!(await table.press(HINT))) await trySomething(table);
  },
};

/** Asks for a hint and then does what it points at. */
export const followingHints: Player = {
  pace: 300,
  patience: 200,
  plays: 'to win',
  takeTurn: async (table) => {
    await table.press(HINT);
    await table.advance(100);
    const hinted = table.stage.locator('[class*="hinted"]:not([disabled])');
    if ((await hinted.count()) > 0) await hinted.first().dispatchEvent('click');
  },
};

const colorsIn = (label: string) => label.replace(/^[^:]*: /, '').split(', ');

interface RingMove {
  from: number;
  to: number;
}

/** Works out all moves of Ring Sort. Every peg lists its rings from the bottom up. */
function sortRings(start: string[][]): RingMove[] {
  const total = start.flat().length;
  const capacity = total / new Set(start.flat()).size;
  const seen = new Set<string>();

  const isSorted = (pegs: string[][]) =>
    pegs.every((peg) => peg.length === 0 || (peg.length === capacity && new Set(peg).size === 1));

  const search = (pegs: string[][], depth: number): null | RingMove[] => {
    if (isSorted(pegs)) return [];
    const key = JSON.stringify([...pegs].sort());
    if (depth > 80 || seen.has(key)) return null;
    seen.add(key);

    for (const [from, peg] of pegs.entries()) {
      const ring = peg.at(-1);
      if (ring === undefined) continue;

      for (const [to, target] of pegs.entries()) {
        const isPointless = target.length === 0 && new Set(peg).size === 1;
        if (from === to || target.length >= capacity || isPointless) continue;
        if (target.length > 0 && target.at(-1) !== ring) continue;
        const next = pegs.map((rings) => [...rings]);
        next[to]?.push(next[from]?.pop() as string);
        const rest = search(next, depth + 1);
        if (rest) return [{ from, to }, ...rest];
      }
    }

    return null;
  };

  return search(start, 0) ?? [];
}

const ringPlan = memoryOf<{ moves: null | RingMove[] }>(() => ({ moves: null }));

export const ringSorter: Player = {
  pace: 200,
  plays: 'to win',
  takeTurn: async (table) => {
    const plan = ringPlan(table);

    plan.moves ??= sortRings(
      (await table.labels(/^Peg/)).map((label) =>
        label.includes('empty') ? [] : colorsIn(label.replace(', top ring first', '')).toReversed()
      )
    );

    const move = plan.moves.shift();
    if (!move) return;
    const pegs = table.stage.locator('button[aria-label^="Peg"]');
    await table.click(pegs.nth(move.from));
    await table.advance(100);
    await table.click(pegs.nth(move.to));
  },
};

const SHUFFLE_STARTS = 40;
const SHUFFLE_STEPS = 400;

/**
 * The puzzle was made by sliding tiles from the solved board. Dealing the same way again with fewer
 * steps shows every board in between, so the way back is known.
 */
function boardsBackToStart(shown: string): string[] {
  const realRandom = Math.random;
  const generator = randomFromSeed(FIFTEEN_SEED);
  const numbers = Array.from({ length: SHUFFLE_STARTS + SHUFFLE_STEPS * 2 }, generator);

  const boardAfter = (steps: number | undefined, skipped: number) => {
    let position = skipped;
    Math.random = () => numbers[position++] ?? 0;

    return JSON.stringify(createFifteenPuzzle(steps));
  };

  try {
    for (let skipped = 0; skipped < SHUFFLE_STARTS; skipped++) {
      if (boardAfter(undefined, skipped) !== shown) continue;
      const boards: string[] = [];

      for (let steps = 1; steps <= SHUFFLE_STEPS; steps++) {
        const board = boardAfter(steps, skipped);
        const earlier = boards.indexOf(board);
        // Going around in a circle is of no use.
        if (earlier === -1) boards.push(board);
        else boards.length = earlier + 1;
        if (board === shown) return boards.toReversed();
      }
    }
  } finally {
    Math.random = realRandom;
  }

  return [];
}

const FIFTEEN_SEED = 15;
const fifteenPlan = memoryOf<{ tiles: null | string[] }>(() => ({ tiles: null }));

async function readFifteenBoard(table: Table): Promise<string> {
  const tiles = await table.stage.locator('button[aria-label^="Tile"]').evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect();

      return { left: box.left, top: box.top, value: Number(element.textContent) };
    })
  );

  const lefts = [...new Set(tiles.map(({ left }) => Math.round(left)))].sort(
    (one, other) => one - other
  );

  const tops = [...new Set(tiles.map(({ top }) => Math.round(top)))].sort(
    (one, other) => one - other
  );

  const board = Array<number>(FIFTEEN_SIZE * FIFTEEN_SIZE).fill(0);

  for (const { left, top, value } of tiles) {
    board[tops.indexOf(Math.round(top)) * FIFTEEN_SIZE + lefts.indexOf(Math.round(left))] = value;
  }

  return JSON.stringify(board);
}

/** The tile that has to be pressed to get from one board to the next: the one that moves. */
function tileBetween(before: string, after: string): string {
  const next = JSON.parse(after) as number[];

  const moved = (JSON.parse(before) as number[]).find(
    (tile, index) => tile && tile !== next[index]
  );

  return String(moved);
}

export const fifteenSolver: Player = {
  pace: 60,
  patience: 420,
  plays: 'to win',
  takeTurn: async (table) => {
    const plan = fifteenPlan(table);

    if (!plan.tiles) {
      await table.openSettings();
      await table.stackTheDeck(FIFTEEN_SEED);
      await table.page.getByRole('button', { name: 'Restart' }).first().click();
      await table.advance(400);
      const boards = boardsBackToStart(await readFifteenBoard(table));

      plan.tiles = boards.slice(1).map((board, index) => tileBetween(boards[index] ?? '', board));
      const solved = JSON.stringify([...Array(15).keys()].map((index) => index + 1).concat(0));
      if (boards.at(-1) !== solved) plan.tiles.push(tileBetween(boards.at(-1) ?? '[]', solved));
    }

    const tile = plan.tiles.shift();
    if (!tile) return;
    // A tile can still be on its way to the last place, so a click by position could miss it.
    const button = table.stage.getByRole('button', { exact: true, name: `Tile ${tile}` });
    await button.dispatchEvent('click');
  },
};

const nonogramPlan = memoryOf<{ cells: null | number[] }>(() => ({ cells: null }));

export const nonogramSolver: Player = {
  pace: 60,
  plays: 'to win',
  takeTurn: async (table) => {
    const plan = nonogramPlan(table);

    if (!plan.cells) {
      const html = await table.stage.innerHTML();

      const cluesOf = (kind: string) =>
        [...html.matchAll(new RegExp(`${kind} \\d+ clue: ([\\d ,]+)`, 'g'))].map((match) =>
          (match[1] ?? '').split(/[ ,]+/).filter(Boolean).map(Number)
        );

      const rows = cluesOf('Row');
      const picture = solveByLogic(rows.length, { columns: cluesOf('Column'), rows });
      if (!picture) throw new Error('The nonogram cannot be solved');
      plan.cells = picture.flatMap((isFilled, cell) => (isFilled ? [cell] : []));
    }

    const cell = plan.cells.shift();
    if (cell === undefined) return;
    await table.click(table.stage.locator('button[aria-label^="Row"]').nth(cell));
  },
};

const FLOOD_COLORS = ['Blue', 'Green', 'Yellow', 'Orange', 'Purple', 'Pink'];

/** Takes in the most cells each time, which is how the game itself sets the number of moves. */
export const flooder: Player = {
  patience: 80,
  plays: 'to win',
  takeTurn: async (table) => {
    const symbols = await table.stage
      .locator('[role="img"] > *')
      .evaluateAll((cells) => cells.map((cell) => (cell.textContent ?? '').trim()));

    const grid = symbols.map((symbol) => (COLOR_SYMBOLS as readonly string[]).indexOf(symbol));
    const color = bestColor(grid, FLOOD_COLORS.length);
    if (color !== null) await table.press(new RegExp(`^${FLOOD_COLORS[color]}, key`));
  },
};

/** All codes of this many pegs from these colours. */
const allCodes = (colors: readonly string[], length: number): string[][] =>
  length === 0
    ? [[]]
    : allCodes(colors, length - 1).flatMap((code) => colors.map((color) => [...code, color]));

/** Only guesses what fits everything the game has said so far, which finds every code in time. */
export const codeBreaker: Player = {
  pace: 200,
  patience: 15,
  plays: 'to win',
  takeTurn: async (table) => {
    const html = await table.stage.innerHTML();

    const guesses = [
      ...html.matchAll(/Guess \d+: ([\w, ]+)\. (\d) in the right place, (\d) right colour/g),
    ].map(([, colors = '', exact, misplaced]) => ({
      colors: colors.toLowerCase().split(', '),
      exact: Number(exact),
      misplaced: Number(misplaced),
    }));

    const palette = (await table.labels(/^(red|blue|green|yellow|purple|orange|pink|white)$/i)).map(
      (name) => name.toLowerCase()
    );

    const length = (await table.labels(/^Slot \d/)).length;
    type Pegs = Parameters<typeof scoreGuess>[0];

    const guess = allCodes([...new Set(palette)], length).find((code) =>
      guesses.every(({ colors, exact, misplaced }) => {
        const score = scoreGuess(code as unknown as Pegs, colors as unknown as Pegs);

        return score.exact === exact && score.misplaced === misplaced;
      })
    );

    for (const color of guess ?? []) await table.press(new RegExp(`^${color}$`, 'i'));
    await table.press(/^submit/i);
  },
};
