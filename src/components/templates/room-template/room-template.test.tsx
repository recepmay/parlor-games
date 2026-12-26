// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { RoomSession } from '@/libraries/utilities/online/room-session';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { hostRoom } from '@/libraries/utilities/online/host-room';
import { joinRoom } from '@/libraries/utilities/online/join-room';
import { recallRoom, rememberRoom } from '@/libraries/utilities/online/room-memory';
import { broadcastRoomNetwork } from '@/libraries/utilities/online/room-network-broadcast';

import RoomTemplate from './room-template';

const opened: RoomSession[] = [];

const renderRoom = () =>
  render(
    <I18nProvider>
      <RoomTemplate />
    </I18nProvider>
  );

/** A match that this device was in as a guest until its page was refreshed. */
async function leaveMatchBehind(code: string) {
  const host = await hostRoom({ capacity: 2, code, name: 'Ada', network: broadcastRoomNetwork });
  opened.push(host);
  host.chooseGame({ difficulty: 'medium', gameSlug: 'nim', maxSeats: 2, minSeats: 2 });
  const guest = await joinRoom({ code, name: 'Boris', network: broadcastRoomNetwork });
  host.start();
  rememberRoom({ code, name: 'Boris', role: 'guest', token: guest.token });
}

beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  window.history.replaceState(null, '', '/room/?network=local');
});

afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
  vi.restoreAllMocks();
});

describe('RoomTemplate', () => {
  it('shows the way in, without accessibility violations', async () => {
    const { container } = renderRoom();

    expect(screen.getByRole('button', { name: 'Find an opponent' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('takes the person straight back to their match after a refresh', async () => {
    await leaveMatchBehind('RMTAAA');
    renderRoom();
    expect(screen.getByText('Taking you back to your room…')).toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Nim' })).toBeInTheDocument(), {
      timeout: 5000,
    });
    expect(screen.getByRole('list', { name: 'Players in the room' })).toHaveTextContent('Boris');
  });

  it('goes to the room of a new invitation instead of the old one', async () => {
    rememberRoom({ code: 'RMTBBB', name: 'Boris', role: 'guest', token: 'old' });
    window.history.replaceState(null, '', '/room/?network=local&code=RMTCCC');
    renderRoom();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(screen.queryByText('Taking you back to your room…')).not.toBeInTheDocument();
  });

  it('forgets the room when the person goes elsewhere', async () => {
    await leaveMatchBehind('RMTDDD');
    const { unmount } = renderRoom();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Nim' })).toBeInTheDocument(), {
      timeout: 5000,
    });

    unmount();

    expect(recallRoom()).toBeNull();
  });
});
