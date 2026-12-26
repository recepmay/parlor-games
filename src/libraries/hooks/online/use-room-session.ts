'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  ClosedCause,
  GameChoice,
  RoomSession,
} from '@/libraries/utilities/online/room-session';
import type { OnlineMatch } from '@/types/game';
import type { Roster } from '@/types/players';
import type { MatchMessage, Room, RoomCode } from '@/types/room';

import { isChatReaction } from '@/libraries/constants/chat-reactions';
import { readStoredText } from '@/libraries/utilities/browser/stored-text';
import { chooseRoomNetwork } from '@/libraries/utilities/online/choose-room-network';
import { findOpponent } from '@/libraries/utilities/online/find-opponent';
import { hostRoom, type HostSnapshot } from '@/libraries/utilities/online/host-room';
import { joinRoom } from '@/libraries/utilities/online/join-room';
import { createMoveInbox, type MoveInbox } from '@/libraries/utilities/online/move-inbox';
import {
  ONLINE_GAMES,
  ROOM_CAPACITY,
  seatRangeOf,
} from '@/libraries/utilities/online/online-games';
import { createRateLimiter, type RateLimiter } from '@/libraries/utilities/online/rate-limiter';
import { returnToRoom } from '@/libraries/utilities/online/return-to-room';
import { createRoomCode } from '@/libraries/utilities/online/room-code';
import {
  forgetRoom,
  matchName,
  readPrivateNote,
  rememberRoom,
  type RoomMemory,
  writePrivateNote,
} from '@/libraries/utilities/online/room-memory';
import {
  type RoomNetwork,
  RoomNetworkError,
  type RoomNetworkErrorReason,
} from '@/libraries/utilities/online/room-network';
import { peerRoomNetwork } from '@/libraries/utilities/online/room-network-peer';
import {
  CHAT_LINES_PER_WINDOW,
  CHAT_WINDOW_MILLISECONDS,
  MAX_CHAT_LENGTH,
} from '@/libraries/utilities/online/room-protocol';
import { stripUnsafeCharacters } from '@/libraries/utilities/online/text-safety';
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';

/** A new code is tried this many times if the one picked happens to be in use. */
const CODE_ATTEMPTS = 4;

/** The match that is being played right now. */
export interface ActiveMatch {
  /**
   * The moves of this playback of the match. It belongs to the match, so that a game that is about
   * to be replaced can never take the moves meant for the one after it.
   */
  inbox: MoveInbox;
  matchId: number;
  /**
   * Goes up each time the match is played from its start, which is also what happens after the
   * connection was lost and found again.
   */
  playback: number;
  roster: Roster;
  seed: number;
}

/** One line of chat, kept with the seat it came from. */
export interface ChatEntry {
  id: number;
  seatId: string;
  text: string;
}

/** A new room has a game from the start, so the host can press Start as soon as a friend arrives. */
const DEFAULT_ROOM_GAME = 'four-in-a-row';

/** Older lines are dropped, so a long evening does not grow the page without end. */
const MAX_CHAT_ENTRIES = 100;

/** Everything `useRoomSession` gives to the page that shows a room. */
export type RoomController = ReturnType<typeof useRoomSession>;

export type RoomRequest =
  | { code: RoomCode; name: string; role: 'guest' }
  /** Opens a room, with a game already picked if one is given. */
  | { gameSlug: null | string; name: string; role: 'match' }
  /** Looks for an opponent, for a particular game or for any game (`gameSlug` null). */
  | { gameSlug?: string; name: string; role: 'host' }
  /** Goes back to the room this tab was in before the page was refreshed. */
  | { memory: RoomMemory; role: 'return' };

export type RoomState =
  | { cause: ClosedCause; phase: 'closed' }
  | {
      isHost: boolean;
      /** True while this device has lost the host and is trying to get back. */
      isReconnecting: boolean;
      /** True for somebody who looks on while others play. */
      isWatching: boolean;
      localSeatId: string;
      match: ActiveMatch | null;
      phase: 'ready';
      room: Room;
      /** The scores reported so far in the current match, by seat. */
      scores: Readonly<Record<string, number>>;
    }
  | { phase: 'connecting' }
  | { phase: 'failed'; reason: RoomNetworkErrorReason }
  | { phase: 'idle' };

type Connection =
  | { cause: ClosedCause; outcome: 'closed'; request: RoomRequest }
  | { outcome: 'failed'; reason: RoomNetworkErrorReason; request: RoomRequest }
  | { outcome: 'open'; request: RoomRequest; room: Room; session: RoomSession };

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
  const [isReconnecting, setIsReconnecting] = useState(false);
  const inbox = useRef<MoveInbox>(createMoveInbox());
  const playbackCount = useRef(0);
  /** The score this device reached, kept in case the connection was down when it was sent. */
  const ownScoreRef = useRef<null | { matchId: number; score: number }>(null);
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
    let hasAutoStarted = false;
    let opened: RoomSession | undefined;
    let stops: Array<() => void> = [];
    const network = chooseRoomNetwork(window.location.search);
    const name = request.role === 'return' ? request.memory.name : request.name;

    const saveSnapshot = (snapshot: HostSnapshot) => {
      // Nobody returns to a waiting place: a search that is refreshed simply starts again.
      if (isCancelled || (request.role === 'match' && !hasAutoStarted)) return;
      rememberRoom({ name, role: 'host', snapshot });
    };

    const handleRoom = (session: RoomSession, room: Room) => {
      if (isCancelled) return;
      setConnection({ outcome: 'open', request, room, session });

      if (!session.isHost) {
        rememberRoom({ code: room.code, name, role: 'guest', token: session.token });
      }

      // Back in the lobby, the last match is over.
      if (room.status === 'lobby') {
        setMatch(null);
        setScores({});
      }

      if (request.role !== 'match') return;

      // The opponent has left and the waiting place was given up when they came, so the search
      // starts again from the beginning.
      if (hasAutoStarted && room.seats.length < 2) {
        setChat([]);
        setRequest({ ...request });

        return;
      }

      // Somebody who asked for an opponent plays as soon as one arrives.
      const isPaired = session.isHost && room.status === 'lobby' && room.seats.length >= 2;

      if (isPaired && !hasAutoStarted) {
        hasAutoStarted = true;
        session.start();
      }
    };

    const handleMessage = (session: RoomSession, message: MatchMessage) => {
      if (message.kind === 'start') {
        const { matchId, roster, seed } = message;
        const ownScore = ownScoreRef.current?.matchId === matchId ? ownScoreRef.current : null;
        inbox.current = createMoveInbox();
        playbackCount.current += 1;
        setMatch({ inbox: inbox.current, matchId, playback: playbackCount.current, roster, seed });
        // A score that was reached while the connection was down has not been heard by anybody.
        setScores(ownScore ? { [session.localSeatId]: ownScore.score } : {});
        if (ownScore) session.send({ kind: 'score', score: ownScore.score });
      } else if (message.kind === 'move') {
        inbox.current.push({ payload: message.payload, seatId: message.seatId });
      } else if (message.kind === 'chat') {
        if (canSay(session, message.text)) addChat(message.seatId, message.text);
      } else if (message.kind === 'score') {
        setScores((previous) => ({ ...previous, [message.seatId]: message.score }));
      }
    };

    const end = (next: Connection) => {
      forgetRoom();
      setIsReconnecting(false);
      setConnection(next);
    };

    const attach = (session: RoomSession) => {
      if (isCancelled) {
        session.leave();

        return;
      }

      opened = session;
      setIsReconnecting(false);
      chooseOpeningGame(request, session);
      stops = [
        session.onRoom((room) => handleRoom(session, room)),
        session.onClosed((cause) => {
          if (isCancelled) return;
          if (cause === 'closed') end({ cause, outcome: 'closed', request });
          else reconnect(session);
        }),
        session.onMessage((message) => handleMessage(session, message)),
      ];
    };

    /** The connection dropped, but the host may still be there. The game stays on screen meanwhile. */
    const reconnect = (lost: RoomSession) => {
      for (const stop of stops.splice(0)) stop();
      opened = undefined;
      setIsReconnecting(true);

      const memory: RoomMemory = {
        code: lost.room().code,
        name,
        role: 'guest',
        token: lost.token,
      };

      returnToRoom({ isCancelled: () => isCancelled, memory, network })
        .then((session) => {
          // The host repeats the chat along with the match.
          if (!isCancelled) setChat([]);
          attach(session);
        })
        .catch(() => {
          if (!isCancelled) end({ cause: 'lost', outcome: 'closed', request });
        });
    };

    openSession(request, network, saveSnapshot, () => isCancelled)
      .then(attach)
      .catch((error: unknown) => {
        if (isCancelled) return;

        if (request.role === 'return') {
          end({ cause: 'lost', outcome: 'closed', request });

          return;
        }

        const reason = error instanceof RoomNetworkError ? error.reason : 'unavailable';
        end({ outcome: 'failed', reason, request });
      });

    return () => {
      isCancelled = true;
      for (const stop of stops) stop();
      // This only runs when the person goes elsewhere. A refresh ends the page without it.
      forgetRoom();
      opened?.leave();
    };
  }, [addChat, request]);

  const open = useCallback((next: RoomRequest) => {
    chatLimiter.current = null;
    ownScoreRef.current = null;
    setIsReconnecting(false);
    setChat([]);
    setConnection(null);
    setMatch(null);
    setScores({});
    setRequest(next);
  }, []);

  const leave = useCallback(() => {
    forgetRoom();
    setIsReconnecting(false);
    setChat([]);
    setRequest(null);
    setConnection(null);
    setMatch(null);
    setScores({});
  }, []);

  const current = connection && connection.request === request ? connection : null;
  const session = current?.outcome === 'open' ? current.session : null;
  const matchId = match?.matchId;
  const matchInbox = match?.inbox;

  const isWatching =
    session !== null &&
    match !== null &&
    !match.roster.some((seat) => seat.id === session.localSeatId);

  const sendChat = useCallback(
    (text: string): boolean => {
      const line = stripUnsafeCharacters(text).trim().slice(0, MAX_CHAT_LENGTH);
      if (!session || !line || !canSay(session, line)) return false;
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
      if (!session || matchId === undefined) return;
      ownScoreRef.current = { matchId, score };
      session.send({ kind: 'score', score });
      setScores((previous) => ({ ...previous, [session.localSeatId]: score }));
    },
    [matchId, session]
  );

  const online: null | OnlineMatch = useMemo(
    () =>
      session && matchId !== undefined && matchInbox
        ? {
            isWatching,
            localSeatId: session.localSeatId,
            readPrivateNote: () => readPrivateNote(matchName(session.room().code, matchId)),
            send: (payload, turn) => session.send({ kind: 'move', payload, turn }),
            subscribe: (listener) => matchInbox.subscribe(listener),
            writePrivateNote: (note) =>
              writePrivateNote(matchName(session.room().code, matchId), note),
          }
        : null,
    [isWatching, matchId, matchInbox, session]
  );

  const state: RoomState = (() => {
    if (!request) return { phase: 'idle' };
    if (!current) return { phase: 'connecting' };
    if (current.outcome === 'failed') return { phase: 'failed', reason: current.reason };
    if (current.outcome === 'closed') return { cause: current.cause, phase: 'closed' };

    return {
      isHost: current.session.isHost,
      isReconnecting,
      isWatching,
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

/** Friends can write what they like. Strangers can only send a reaction. */
const canSay = (session: RoomSession, text: string): boolean =>
  session.room().isBetweenStrangers !== true || isChatReaction(text);

/** A new room starts with the game asked for, or the default. An opponent's game is agreed when they come. */
function chooseOpeningGame(request: RoomRequest, session: RoomSession) {
  if (request.role !== 'host') return;
  const gameSlug = request.gameSlug ?? DEFAULT_ROOM_GAME;
  const game = ONLINE_GAMES.find((candidate) => candidate.slug === gameSlug);
  if (game) session.chooseGame({ difficulty: 'medium', gameSlug: game.slug, ...seatRangeOf(game) });
}

async function openSession(
  request: RoomRequest,
  network: RoomNetwork,
  onSnapshot: (snapshot: HostSnapshot) => void,
  isCancelled: () => boolean
): Promise<RoomSession> {
  // Without a connection nothing can work, so say so at once instead of after a long wait.
  if (!navigator.onLine && network === peerRoomNetwork) throw new RoomNetworkError('unavailable');

  if (request.role === 'return') {
    return returnToRoom({ isCancelled, memory: request.memory, network, onSnapshot });
  }

  const picture = findPicture(readStoredText(PICTURE_KEY));

  if (request.role === 'guest') {
    return joinRoom({ code: request.code, name: request.name, network, picture });
  }

  if (request.role === 'match') {
    return findOpponent({
      name: request.name,
      network,
      onSnapshot,
      picture,
      wantedGame: request.gameSlug,
    });
  }

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await hostRoom({
        capacity: ROOM_CAPACITY,
        code: createRoomCode(),
        name: request.name,
        network,
        onSnapshot,
        picture,
      });
    } catch (error) {
      const isCodeTaken = error instanceof RoomNetworkError && error.reason === 'code-taken';
      if (!isCodeTaken || attempt >= CODE_ATTEMPTS) throw error;
    }
  }
}
