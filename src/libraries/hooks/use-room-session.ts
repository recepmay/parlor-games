'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { OnlineMatch } from '@/types/game';
import type { Roster } from '@/types/players';
import type { Room, RoomCode } from '@/types/room';

import { findOpponent } from '@/libraries/utilities/find-opponent';
import { bucketFor } from '@/libraries/utilities/matchmaking';
import { createMoveInbox, type MoveInbox } from '@/libraries/utilities/move-inbox';
import {
  ONLINE_GAMES,
  pickRandomOnlineGame,
  ROOM_CAPACITY,
  seatRangeOf,
} from '@/libraries/utilities/online-games';
import { createRateLimiter, type RateLimiter } from '@/libraries/utilities/rate-limiter';
import { createRoomCode } from '@/libraries/utilities/room-code';
import {
  type RoomNetwork,
  RoomNetworkError,
  type RoomNetworkErrorReason,
} from '@/libraries/utilities/room-network';
import { broadcastRoomNetwork } from '@/libraries/utilities/room-network-broadcast';
import { peerRoomNetwork } from '@/libraries/utilities/room-network-peer';
import {
  CHAT_LINES_PER_WINDOW,
  CHAT_WINDOW_MILLISECONDS,
  MAX_CHAT_LENGTH,
} from '@/libraries/utilities/room-protocol';
import {
  type GameChoice,
  hostRoom,
  joinRoom,
  type RoomSession,
} from '@/libraries/utilities/room-session';
import { stripUnsafeCharacters } from '@/libraries/utilities/text-safety';

/** A new code is tried this many times if the one picked happens to be in use. */
const CODE_ATTEMPTS = 4;

/** The match that is being played right now. */
export interface ActiveMatch {
  matchId: number;
  roster: Roster;
  seed: number;
}

/** One line of chat, kept with the seat it came from. */
export interface ChatEntry {
  id: number;
  seatId: string;
  text: string;
}

/** Older lines are dropped, so a long evening does not grow the page without end. */
const MAX_CHAT_ENTRIES = 100;

/** Everything `useRoomSession` gives to the page that shows a room. */
export type RoomController = ReturnType<typeof useRoomSession>;

export type RoomRequest =
  | { code: RoomCode; name: string; role: 'guest' }
  /** Opens a room, with a game already picked if one is given. */
  | { gameSlug: null | string; name: string; role: 'match' }
  /** Looks for an opponent, for a particular game or for any game (`gameSlug` null). */
  | { gameSlug?: string; name: string; role: 'host' };

export type RoomState =
  | {
      isHost: boolean;
      localSeatId: string;
      match: ActiveMatch | null;
      phase: 'ready';
      room: Room;
      /** The scores reported so far in the current match, by seat. */
      scores: Readonly<Record<string, number>>;
    }
  | { phase: 'closed' }
  | { phase: 'connecting' }
  | { phase: 'failed'; reason: RoomNetworkErrorReason }
  | { phase: 'idle' };

type Connection =
  | { outcome: 'closed'; request: RoomRequest }
  | { outcome: 'failed'; reason: RoomNetworkErrorReason; request: RoomRequest }
  | { outcome: 'open'; request: RoomRequest; room: Room; session: RoomSession };

/**
 * `?network=local` keeps a room inside one browser, between tabs. It needs no internet, which is
 * how rooms are tried out. Everybody else uses the peer-to-peer link.
 */
export function chooseRoomNetwork(search: string): RoomNetwork {
  return new URLSearchParams(search).get('network') === 'local'
    ? broadcastRoomNetwork
    : peerRoomNetwork;
}

/**
 * One online room, from the point of view of this device: opening or joining it, who is in it, the
 * match being played, and the scores and moves that come in from the other seats.
 */
export function useRoomSession() {
  const [request, setRequest] = useState<null | RoomRequest>(null);
  const [connection, setConnection] = useState<Connection | null>(null);
  const [match, setMatch] = useState<ActiveMatch | null>(null);
  const [scores, setScores] = useState<Readonly<Record<string, number>>>({});
  const [chat, setChat] = useState<readonly ChatEntry[]>([]);
  const inbox = useRef<MoveInbox>(createMoveInbox());
  const nextChatId = useRef(0);
  const chatLimiter = useRef<null | RateLimiter>(null);

  const addChat = useCallback((seatId: string, text: string) => {
    nextChatId.current += 1;
    const entry: ChatEntry = { id: nextChatId.current, seatId, text };
    setChat((previous) => [...previous, entry].slice(-MAX_CHAT_ENTRIES));
  }, []);

  useEffect(() => {
    if (!request) return;
    let isCancelled = false;
    const stops: Array<() => void> = [];
    let opened: RoomSession | undefined;
    const network = chooseRoomNetwork(window.location.search);

    openSession(request, network)
      .then((session) => {
        if (isCancelled) {
          session.leave();
          return;
        }
        opened = session;
        chooseOpeningGame(request, session);
        let hasAutoStarted = false;
        stops.push(
          session.onRoom((room) => {
            if (isCancelled) return;
            setConnection({ outcome: 'open', request, room, session });
            // Back in the lobby, the last match is over.
            if (room.status === 'lobby') {
              setMatch(null);
              setScores({});
            }
            // Whoever the opponent was has left, so the next person to arrive starts a new match.
            if (room.seats.length < 2) hasAutoStarted = false;
            // Somebody who asked for an opponent plays as soon as one arrives.
            const isReadyToAutoStart =
              request.role === 'match' &&
              session.isHost &&
              room.status === 'lobby' &&
              room.seats.length >= 2;
            if (isReadyToAutoStart && !hasAutoStarted) {
              hasAutoStarted = true;
              session.start();
            }
          }),
          session.onClosed(() => {
            if (!isCancelled) setConnection({ outcome: 'closed', request });
          }),
          session.onMessage((message) => {
            if (message.kind === 'start') {
              inbox.current = createMoveInbox();
              setScores({});
              setMatch({ matchId: message.matchId, roster: message.roster, seed: message.seed });
            } else if (message.kind === 'move') {
              inbox.current.push({ payload: message.payload, seatId: message.seatId });
            } else if (message.kind === 'chat') {
              addChat(message.seatId, message.text);
            } else if (message.kind === 'score') {
              setScores((previous) => ({ ...previous, [message.seatId]: message.score }));
            }
          })
        );
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        const reason = error instanceof RoomNetworkError ? error.reason : 'unavailable';
        setConnection({ outcome: 'failed', reason, request });
      });

    return () => {
      isCancelled = true;
      for (const stop of stops) stop();
      opened?.leave();
    };
  }, [addChat, request]);

  const open = useCallback((next: RoomRequest) => {
    chatLimiter.current = null;
    setChat([]);
    setConnection(null);
    setMatch(null);
    setScores({});
    setRequest(next);
  }, []);

  const leave = useCallback(() => {
    setChat([]);
    setRequest(null);
    setConnection(null);
    setMatch(null);
    setScores({});
  }, []);

  const current = connection && connection.request === request ? connection : null;
  const session = current?.outcome === 'open' ? current.session : null;
  const matchId = match?.matchId;

  const sendChat = useCallback(
    (text: string): boolean => {
      const line = stripUnsafeCharacters(text).trim().slice(0, MAX_CHAT_LENGTH);
      if (!session || !line) return false;
      chatLimiter.current ??= createRateLimiter(CHAT_LINES_PER_WINDOW, CHAT_WINDOW_MILLISECONDS);
      // The host drops lines over the limit, so the sender is told here rather than left unheard.
      if (!chatLimiter.current.tryTake()) return false;
      session.send({ kind: 'chat', text: line });
      addChat(session.localSeatId, line);
      return true;
    },
    [addChat, session]
  );

  const start = useCallback(() => session?.start(), [session]);
  const chooseGame = useCallback((choice: GameChoice) => session?.chooseGame(choice), [session]);
  const returnToLobby = useCallback(() => session?.returnToLobby(), [session]);

  const reportScore = useCallback(
    (score: number) => {
      if (!session) return;
      session.send({ kind: 'score', score });
      setScores((previous) => ({ ...previous, [session.localSeatId]: score }));
    },
    [session]
  );

  const online: null | OnlineMatch = useMemo(
    () =>
      session && matchId !== undefined
        ? {
            localSeatId: session.localSeatId,
            send: (payload, turn) => session.send({ kind: 'move', payload, turn }),
            subscribe: (listener) => inbox.current.subscribe(listener),
          }
        : null,
    [matchId, session]
  );

  const state: RoomState = (() => {
    if (!request) return { phase: 'idle' };
    if (!current) return { phase: 'connecting' };
    if (current.outcome === 'failed') return { phase: 'failed', reason: current.reason };
    if (current.outcome === 'closed') return { phase: 'closed' };
    return {
      isHost: current.session.isHost,
      localSeatId: current.session.localSeatId,
      match,
      phase: 'ready',
      room: current.room,
      scores,
    };
  })();

  return {
    chat,
    chooseGame,
    leave,
    online,
    open,
    reportScore,
    returnToLobby,
    sendChat,
    start,
    state,
  };
}

/** The room's host picks a game on arrival when the request names one, or when a match was asked for. */
function chooseOpeningGame(request: RoomRequest, session: RoomSession) {
  if (!session.isHost || request.role === 'guest') return;
  const game =
    request.gameSlug !== null && request.gameSlug !== undefined
      ? ONLINE_GAMES.find((candidate) => candidate.slug === request.gameSlug)
      : request.role === 'match'
        ? pickRandomOnlineGame()
        : undefined;
  if (game) session.chooseGame({ difficulty: 'medium', gameSlug: game.slug, ...seatRangeOf(game) });
}

async function openSession(request: RoomRequest, network: RoomNetwork): Promise<RoomSession> {
  // Without a connection nothing can work, so say so at once instead of after a long wait.
  if (!navigator.onLine && network === peerRoomNetwork) throw new RoomNetworkError('unavailable');
  if (request.role === 'guest') {
    return joinRoom({ code: request.code, name: request.name, network });
  }
  if (request.role === 'match') {
    return findOpponent({ bucket: bucketFor(request.gameSlug), name: request.name, network });
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await hostRoom({
        capacity: ROOM_CAPACITY,
        code: createRoomCode(),
        name: request.name,
        network,
      });
    } catch (error) {
      const isCodeTaken = error instanceof RoomNetworkError && error.reason === 'code-taken';
      if (!isCodeTaken || attempt >= CODE_ATTEMPTS) throw error;
    }
  }
}
