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

    fireEvent.click(screen.getByRole('button', { name: 'Create a room' }));

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('joins with a code, and explains a wrong one only once it is sent', () => {
    const onJoin = vi.fn();
    renderEntry({ onJoin });
    const codeField = screen.getByLabelText('Room code');
    const joinButton = screen.getByRole('button', { name: 'Join' });

    fireEvent.change(codeField, { target: { value: 'nope' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(joinButton);
    expect(screen.getByRole('alert')).toHaveTextContent('That is not a room code');
    expect(onJoin).not.toHaveBeenCalled();

    fireEvent.change(codeField, { target: { value: 'k7mq2x' } });
    fireEvent.click(joinButton);
    expect(onJoin).toHaveBeenCalledWith('K7MQ2X');
  });

  it('joins with a pasted invite link', () => {
    const onJoin = vi.fn();
    renderEntry({ onJoin });

    fireEvent.change(screen.getByLabelText('Room code'), {
      target: { value: 'https://example.com/room/?code=K7MQ2X' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join' }));

    expect(onJoin).toHaveBeenCalledWith('K7MQ2X');
  });

  it('offers a one tap join for somebody who was invited', () => {
    const onJoin = vi.fn();
    renderEntry({ inviteCode: 'K7MQ2X', onJoin });

    fireEvent.click(screen.getByRole('button', { name: 'Join the room' }));

    expect(onJoin).toHaveBeenCalledWith('K7MQ2X');
  });

  it('shows an invited person the invitation first, and the other ways on request', () => {
    renderEntry({ inviteCode: 'K7MQ2X' });
    expect(screen.queryByRole('button', { name: 'Find an opponent' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Other ways to play online' }));

    expect(screen.getByRole('button', { name: 'Find an opponent' })).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const invited = renderEntry({ inviteCode: 'K7MQ2X' });
    expect(await axe(invited.container)).toHaveNoViolations();
    invited.unmount();

    const { container } = renderEntry();
    expect(await axe(container)).toHaveNoViolations();
  });
});
