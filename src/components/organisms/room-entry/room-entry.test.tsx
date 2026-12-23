// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RoomEntry, { type RoomEntryProps } from './room-entry';

const PROPS: RoomEntryProps = {
  gameOptions: [
    { label: 'Any game (random)', value: 'any' },
    { label: 'Tic-Tac-Toe', value: 'tic-tac-toe' },
  ],
  inviteCode: null,
  name: '',
  onCreate: () => undefined,
  onFindOpponent: () => undefined,
  onJoin: () => undefined,
  onNameChange: () => undefined,
  preferredGame: 'any',
};

const renderEntry = (overrides: Partial<RoomEntryProps> = {}) =>
  render(
    <I18nProvider>
      <RoomEntry {...PROPS} {...overrides} />
    </I18nProvider>
  );

describe('RoomEntry', () => {
  it('looks for an opponent in any game by default', () => {
    const onFindOpponent = vi.fn();
    renderEntry({ onFindOpponent });

    fireEvent.click(screen.getByRole('button', { name: 'Find an opponent' }));

    expect(onFindOpponent).toHaveBeenCalledWith(null);
  });

  it('looks for an opponent in the game that was chosen', () => {
    const onFindOpponent = vi.fn();
    renderEntry({ onFindOpponent });

    fireEvent.change(screen.getByLabelText('Game'), { target: { value: 'tic-tac-toe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find an opponent' }));

    expect(onFindOpponent).toHaveBeenCalledWith('tic-tac-toe');
  });

  it('creates a room', () => {
    const onCreate = vi.fn();
    renderEntry({ onCreate });

    fireEvent.click(screen.getByRole('button', { name: 'Create room' }));

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('joins only with a valid code', () => {
    const onJoin = vi.fn();
    renderEntry({ onJoin });
    const joinButton = screen.getByRole('button', { name: 'Join room' });

    fireEvent.change(screen.getByLabelText('Room code'), { target: { value: 'nope' } });
    expect(joinButton).toBeDisabled();
    expect(screen.getByText(/Room codes have 6 letters/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Room code'), { target: { value: 'k7mq2x' } });
    fireEvent.click(joinButton);

    expect(onJoin).toHaveBeenCalledWith('K7MQ2X');
  });

  it('offers a one tap join for somebody who was invited', () => {
    const onJoin = vi.fn();
    renderEntry({ inviteCode: 'K7MQ2X', onJoin });

    fireEvent.click(screen.getByRole('button', { name: 'Join the room' }));

    expect(onJoin).toHaveBeenCalledWith('K7MQ2X');
  });

  it('has no accessibility violations', async () => {
    const { container } = renderEntry({ inviteCode: 'K7MQ2X' });

    expect(await axe(container)).toHaveNoViolations();
  });
});
