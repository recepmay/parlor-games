import { vi } from 'vitest';

import type { OnlineMatch } from '@/types/game';

/** A line to the other seats that tests can listen to and speak through. */
export function createOnlineMatchStub(localSeatId: string, savedNote: unknown = null) {
  const send = vi.fn();
  let privateNote = savedNote;
  let listener: (payload: unknown, seatId: string) => void = () => undefined;

  const online: OnlineMatch = {
    localSeatId,
    readPrivateNote: () => privateNote,
    send,
    subscribe: (nextListener) => {
      listener = nextListener;

      return () => undefined;
    },
    writePrivateNote: (note) => {
      privateNote = note;
    },
  };

  return { deliver: (payload: unknown, seatId: string) => listener(payload, seatId), online, send };
}

export const ONLINE_PLAYERS_STUB = [
  { id: 'seat-1', kind: 'human', name: 'Ada', tone: 'you' },
  { id: 'seat-2', kind: 'human', name: 'Bo', tone: 'cpu' },
] as const;
