'use client';

import { type KeyboardEvent, useState } from 'react';

export interface GridNavigation {
  /** Props for one cell of the grid, which must be a direct child of the grid element. Only the active cell is a tab stop. */
  cellProps: (index: number) => {
    'data-grid-index': number;
    onFocus: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    tabIndex: -1 | 0;
  };
}

const MOVES: Record<string, { columns: number; rows: number }> = {
  ArrowDown: { columns: 0, rows: 1 },
  ArrowLeft: { columns: -1, rows: 0 },
  ArrowRight: { columns: 1, rows: 0 },
  ArrowUp: { columns: 0, rows: -1 },
};

/**
 * Keyboard use of a grid of buttons. The grid is one tab stop and the arrow keys move
 * between cells, so a board of a hundred squares does not cost a hundred presses of Tab.
 * Cells must stay focusable, so a square that cannot be used is marked with
 * `aria-disabled` and ignores clicks rather than being `disabled`.
 */
export function useGridNavigation(columns: number, cellCount: number): GridNavigation {
  const [activeIndex, setActiveIndex] = useState(0);
  const rows = Math.ceil(cellCount / columns);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const move = MOVES[event.key];
    if (!move) return;
    const index = Number(event.currentTarget.dataset.gridIndex);
    const column = (index % columns) + move.columns;
    const row = Math.floor(index / columns) + move.rows;
    if (column < 0 || column >= columns || row < 0 || row >= rows) return;
    const next = row * columns + column;
    if (next >= cellCount) return;
    event.preventDefault();
    setActiveIndex(next);
    event.currentTarget.parentElement
      ?.querySelector<HTMLElement>(`[data-grid-index="${next}"]`)
      ?.focus();
  };

  return {
    cellProps: (index) => ({
      'data-grid-index': index,
      onFocus: () => setActiveIndex(index),
      onKeyDown,
      tabIndex: index === activeIndex ? 0 : -1,
    }),
  };
}
