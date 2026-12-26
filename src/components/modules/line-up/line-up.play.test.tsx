// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import LineUp from './line-up';

afterEach(() => vi.restoreAllMocks());

const items = () =>
  within(screen.getByRole('list', { name: 'Items to put in order' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '');

describe('a match of Line Up', () => {
  it('goes on for four rounds and compares the orders', () => {
    const onFinish = sitAt(LineUp);

    const result = playOn(
      onFinish,
      () => pressIfShown('Check my order') || pressIfShown(/^(next|see)/i),
      { pace: 2_000 }
    );

    expect(result.summary).toMatch(/^Final score: you \d+, CPU \d+$/);
  });

  it('moves an item with the arrow buttons and tells where it is now', () => {
    sitAt(LineUp);
    const before = items();
    const [down] = screen.getAllByRole('button', { name: /^Move .* down$/ });
    fireEvent.click(down as HTMLElement);
    const after = items();
    expect(after[1]).toBe(before[0]);
    expect(after[0]).toBe(before[1]);
    expect(screen.getByText(/is now number 2/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Move .* up$/ })[1] as HTMLElement);
    expect(items()).toEqual(before);
  });
});
