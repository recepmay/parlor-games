// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RoomSearch, { type RoomSearchProps } from './room-search';

const PROPS: RoomSearchProps = {
  gameLabel: 'Four in a Row',
  onCancel: () => undefined,
  onCreateRoom: () => undefined,
  playerName: 'Ada',
};

const renderSearch = (overrides: Partial<RoomSearchProps> = {}) =>
  render(
    <I18nProvider>
      <RoomSearch {...PROPS} {...overrides} />
    </I18nProvider>
  );

afterEach(() => vi.useRealTimers());

describe('RoomSearch', () => {
  it('says which game is being looked for, and nothing about chat or rooms', async () => {
    const { container } = renderSearch();

    expect(screen.getByText(/Four in a Row/)).toBeInTheDocument();
    expect(screen.queryByRole('log')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Create a room' })).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('can be cancelled', () => {
    const onCancel = vi.fn();
    renderSearch({ onCancel });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('offers a room for friends when nobody has come after a while', () => {
    vi.useFakeTimers();
    const onCreateRoom = vi.fn();
    renderSearch({ onCreateRoom });

    act(() => {
      vi.advanceTimersByTime(21_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create a room' }));

    expect(onCreateRoom).toHaveBeenCalledTimes(1);
  });
});
