// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { Room } from '@/types/room';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RoomLobby, { type RoomLobbyProps } from './room-lobby';

const ROOM: Room = {
  capacity: 6,
  code: 'K7MQ2X',
  difficulty: 'medium',
  gameSlug: null,
  hostSeatId: 'seat-1',
  matchId: 0,
  maxSeats: 6,
  minSeats: 2,
  seats: [
    { id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' },
    { id: 'seat-2', isConnected: true, kind: 'human', name: 'Boris', tone: 'cpu' },
  ],
  status: 'lobby',
};

const PROPS: RoomLobbyProps = {
  isHost: true,
  localSeatId: 'seat-1',
  onChooseGame: () => undefined,
  onLeave: () => undefined,
  onStart: () => undefined,
  room: ROOM,
};

const renderLobby = (overrides: Partial<RoomLobbyProps> = {}) =>
  render(
    <I18nProvider>
      <RoomLobby {...PROPS} {...overrides} />
    </I18nProvider>
  );

describe('RoomLobby', () => {
  it('shows the room code and who is here', () => {
    renderLobby();

    expect(screen.getByLabelText('Room code: K 7 M Q 2 X')).toBeInTheDocument();
    expect(screen.getByText('Boris')).toBeInTheDocument();
  });

  it('keeps Start off until a game is picked', () => {
    renderLobby();

    expect(screen.getByRole('button', { name: 'Start match' })).toBeDisabled();
  });

  it('lets the host pick a game for two people', () => {
    const onChooseGame = vi.fn();
    renderLobby({ onChooseGame });

    fireEvent.click(screen.getByRole('radio', { name: /Tic-Tac-Toe/ }));

    expect(onChooseGame).toHaveBeenCalledWith(
      expect.objectContaining({ gameSlug: 'tic-tac-toe', maxSeats: 2, minSeats: 2 })
    );
  });

  it('starts a picked game that fits the people here', () => {
    const onStart = vi.fn();
    renderLobby({
      onStart,
      room: { ...ROOM, gameSlug: 'tic-tac-toe', maxSeats: 2, minSeats: 2 },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Start match' }));

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("shows a guest the host's choice without letting them change it or start", () => {
    renderLobby({
      isHost: false,
      localSeatId: 'seat-2',
      room: { ...ROOM, gameSlug: 'tic-tac-toe', maxSeats: 2, minSeats: 2 },
    });

    expect(screen.getByRole('region', { name: 'Game' })).toHaveTextContent('Tic-Tac-Toe');
    expect(screen.queryByRole('radio', { name: /Gap Glider/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change game' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Start match' })).toBeNull();
  });

  it('lets the host change the game after one is picked', () => {
    renderLobby({ room: { ...ROOM, gameSlug: 'tic-tac-toe', maxSeats: 2, minSeats: 2 } });
    expect(screen.queryByRole('radio', { name: /Gap Glider/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Change game' }));

    expect(screen.getByRole('radio', { name: /Gap Glider/ })).toBeInTheDocument();
  });

  it('says so when there are too many people for the picked game', () => {
    renderLobby({
      room: {
        ...ROOM,
        gameSlug: 'sea-battle',
        maxSeats: 2,
        minSeats: 2,
        seats: [
          ...ROOM.seats,
          { id: 'seat-3', isConnected: true, kind: 'human', name: 'Cem', tone: 'mint' },
        ],
      },
    });

    expect(screen.getByText(/Too many people for this game/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start match' })).toBeDisabled();
  });

  it('asks for a difficulty only where it changes the match', () => {
    const versus = renderLobby({ room: { ...ROOM, gameSlug: 'four-in-a-row', maxSeats: 2 } });
    expect(screen.queryByRole('radiogroup', { name: 'Difficulty' })).toBeNull();
    versus.unmount();

    renderLobby({ room: { ...ROOM, gameSlug: 'gap-glider' } });
    expect(screen.getByRole('radiogroup', { name: 'Difficulty' })).toBeInTheDocument();
  });

  it('has no chat: talking starts with the match', () => {
    renderLobby();

    expect(screen.queryByRole('log')).toBeNull();
  });

  it('stops inviting once the room is full', () => {
    renderLobby({ room: { ...ROOM, capacity: 2 } });

    expect(screen.queryByLabelText(/Room code/)).toBeNull();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderLobby();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('says who plays and who watches when a game has too few places', () => {
    const third = { id: 'seat-3', isConnected: true, kind: 'human', name: 'Cem', tone: 'sun' };
    const seats = [...ROOM.seats, third] as Room['seats'];

    renderLobby({
      room: { ...ROOM, gameSlug: 'checkers', maxSeats: 2, seats },
    });

    expect(screen.getByText('Playing: Ada, Boris. Watching this time: Cem.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start match' })).toBeEnabled();
  });
});
