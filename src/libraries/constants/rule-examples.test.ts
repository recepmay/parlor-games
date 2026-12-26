import { describe, expect, it } from 'vitest';

import ui from '@/locales/en/ui.json';

import { type ExampleBoard, readSquare, RULE_EXAMPLES } from './rule-examples';

const squaresOf = (board: ExampleBoard) =>
  board.map((line) => line.split(' ').map((word) => readSquare(word)));

const stepsOf = (slug: keyof typeof RULE_EXAMPLES) => RULE_EXAMPLES[slug].map(squaresOf);

describe('the examples of the rules', () => {
  it.each(Object.entries(RULE_EXAMPLES))('of %s are whole, with words for each', (slug, boards) => {
    const words = (ui.games as Record<string, { example?: string[] }>)[slug]?.example;
    expect(words).toHaveLength(boards.length);

    for (const board of boards) {
      const squares = squaresOf(board);
      expect(new Set(squares.map(({ length }) => length)).size).toBe(1);
      for (const { tone } of squares.flat()) expect(tone).toBeDefined();
    }
  });

  it('shows kings that follow every rule', () => {
    const squares = stepsOf('kings')[1] ?? [];

    const kings = squares.flatMap((line, row) =>
      line.flatMap(({ text, tone }, column) => (text ? [{ column, row, tone }] : []))
    );

    expect(kings).toHaveLength(4);
    for (const key of ['column', 'row', 'tone'] as const)
      expect(new Set(kings.map((king) => king[key])).size).toBe(4);
    for (const [index, king] of kings.entries())
      expect(Math.abs(king.column - (kings[index + 1]?.column ?? 9))).toBeGreaterThan(1);
  });

  it('cuts rectangles as large as their numbers', () => {
    const squares = (stepsOf('shikaku')[1] ?? []).flat();

    for (const { text, tone } of squares.filter((square) => square.text))
      expect(squares.filter((square) => square.tone === tone)).toHaveLength(Number(text));
  });

  it('counts the mines around a square', () => {
    for (const squares of stepsOf('minesweeper')) {
      squares.forEach((line, row) =>
        line.forEach(({ isMarked, text }, column) => {
          if (isMarked) return;

          const mines = squares
            .slice(Math.max(0, row - 1), row + 2)
            .flatMap((near) => near.slice(Math.max(0, column - 1), column + 2))
            .filter((square) => square.isMarked);

          expect(mines).toHaveLength(Number(text));
        })
      );
    }
  });

  it('compares a guess with the word', () => {
    const [guess, word] = stepsOf('five-letters').map(([line]) => line ?? []);
    const letters = (word ?? []).map(({ text }) => text);

    (guess ?? []).forEach(({ text, tone }, place) =>
      expect(tone).toBe(letters[place] === text ? 'blue' : letters.includes(text) ? 'near' : 'ink')
    );
  });
});
