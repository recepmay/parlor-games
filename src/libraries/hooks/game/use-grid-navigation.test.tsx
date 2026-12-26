// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useGridNavigation } from './use-grid-navigation';

function Grid() {
  const navigation = useGridNavigation(3, 8);

  return (
    <div>
      {Array.from({ length: 8 }, (_, index) => (
        <button key={index} type="button" {...navigation.cellProps(index)}>
          {`cell ${index}`}
        </button>
      ))}
    </div>
  );
}

describe('useGridNavigation', () => {
  it('makes only one cell a tab stop', () => {
    render(<Grid />);

    expect(screen.getAllByRole('button').filter((button) => button.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'cell 0' }).tabIndex).toBe(0);
  });

  it('moves with the arrow keys and follows the focus', () => {
    render(<Grid />);
    const first = screen.getByRole('button', { name: 'cell 0' });
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'cell 1' }));
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'cell 4' }));
    expect(screen.getByRole('button', { name: 'cell 4' }).tabIndex).toBe(0);
    expect(screen.getByRole('button', { name: 'cell 0' }).tabIndex).toBe(-1);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'cell 0' }));
  });

  it('stops at the edges and in the empty corner of the last row', () => {
    render(<Grid />);
    const first = screen.getByRole('button', { name: 'cell 0' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    fireEvent.keyDown(first, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(first);

    const last = screen.getByRole('button', { name: 'cell 7' });
    last.focus();
    fireEvent.keyDown(last, { key: 'ArrowRight' });
    fireEvent.keyDown(last, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(screen.getByRole('button', { name: 'cell 5' }), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(last);
  });
});
