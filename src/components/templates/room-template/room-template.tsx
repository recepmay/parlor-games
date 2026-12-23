'use client';

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { RoomRequest } from '@/libraries/hooks/use-room-session';

import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import RoomEntry, { ANY_GAME_VALUE } from '@/components/organisms/room-entry/room-entry';
import RoomLobby from '@/components/organisms/room-lobby/room-lobby';
import RoomSearch from '@/components/organisms/room-search/room-search';
import GameTemplate from '@/components/templates/game-template/game-template';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { usePlayerNames } from '@/libraries/hooks/use-player-names';
import { useRoomSession } from '@/libraries/hooks/use-room-session';
import { useTabAlert } from '@/libraries/hooks/use-tab-alert';
import { createNickname } from '@/libraries/utilities/nickname';
import { ONLINE_GAMES } from '@/libraries/utilities/online-games';
import {
  forgetInviteCode,
  readInviteCode,
  readRequestedGame,
} from '@/libraries/utilities/room-link';
import { recallRoom } from '@/libraries/utilities/room-memory';
import { playSound } from '@/libraries/utilities/sounds';

import styles from './room-template.module.scss';

// The address of the page is read without a subscription: it only changes when the page does.
const subscribeToNothing = () => () => undefined;
const readSearch = () => window.location.search;
const readNoSearch = () => '';

/** The room this tab was in before a refresh, unless the address invites the person to another one. */
function readRoomToReturnTo() {
  const memory = recallRoom();
  const inviteCode = readInviteCode(window.location.search);
  const code = memory?.role === 'host' ? memory.snapshot.room.code : memory?.code;
  return memory && (inviteCode === null || inviteCode === code) ? memory : null;
}
const hasRoomToReturnTo = () => readRoomToReturnTo() !== null;
const hasNoRoom = () => false;

/**
 * The online room page. It owns the one room this device is in and shows the step the room is at:
 * the way in, the lobby, then the game. It lives on its own page, outside any one game, because
 * a room is a place friends gather, and the game is chosen inside it.
 */
function RoomTemplate() {
  const { t } = useT();
  const room = useRoomSession();
  const { names, setName } = usePlayerNames();
  const search = useSyncExternalStore(subscribeToNothing, readSearch, readNoSearch);
  const stageRef = useRef<HTMLDivElement>(null);
  const [openedRequest, setOpenedRequest] = useState<null | RoomRequest>(null);
  const inviteCode = readInviteCode(search);
  const requestedGame = readRequestedGame(search);
  const preferredGame = ONLINE_GAMES.some((game) => game.slug === requestedGame)
    ? (requestedGame ?? ANY_GAME_VALUE)
    : ANY_GAME_VALUE;
  const { state } = room;
  const { open: openRoom } = room;

  // After a refresh the person is taken straight back to their match.
  const isReturning =
    useSyncExternalStore(subscribeToNothing, hasRoomToReturnTo, hasNoRoom) &&
    state.phase === 'idle';
  useEffect(() => {
    const timer = setTimeout(() => {
      const memory = readRoomToReturnTo();
      if (memory) openRoom({ memory, role: 'return' });
    });
    return () => clearTimeout(timer);
  }, [openRoom]);

  // The step the room is at. When it changes the screen is replaced, so keyboard focus moves to
  // the new screen instead of being lost with the button that was pressed.
  // Looking for an opponent is one step to the person, whatever the connection is doing meanwhile.
  const searchRequest = openedRequest?.role === 'match' ? openedRequest : null;
  const isSearching =
    searchRequest !== null &&
    (state.phase === 'connecting' ||
      (state.phase === 'ready' && !state.match && state.room.seats.length < 2));
  const stage = isSearching
    ? 'search'
    : state.phase === 'ready'
      ? state.match
        ? 'match'
        : 'lobby'
      : state.phase;
  useEffect(() => {
    if (stage === 'idle') return;
    window.scrollTo(0, 0);
    stageRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // People switch to a messenger to send the link, so the tab tells them when something happens.
  const newestSeat = state.phase === 'ready' ? state.room.seats.at(-1) : undefined;
  useTabAlert(
    stage === 'match'
      ? t('room.announceMatch')
      : stage === 'lobby' && newestSeat && state.phase === 'ready' && state.room.seats.length > 1
        ? t('room.announceJoined', { name: newestSeat.name })
        : null
  );

  const seatCount = state.phase === 'ready' ? state.room.seats.length : 0;
  useEffect(() => {
    if (stage === 'lobby' && seatCount > 1) playSound('join');
  }, [seatCount, stage]);

  // Somebody who typed no name gets a friendly one, picked when they act so every render agrees.
  const nameForRoom = () => names[0]?.trim() || createNickname();
  const open = (request: RoomRequest) => {
    setOpenedRequest(request);
    room.open(request);
  };
  const createRoom = () =>
    open({
      gameSlug: preferredGame === ANY_GAME_VALUE ? undefined : preferredGame,
      name: nameForRoom(),
      role: 'host',
    });
  const leave = () => {
    // The invite code was for the room just left, so it must not greet the person again.
    forgetInviteCode();
    room.leave();
  };

  const gameOptions = [
    { label: t('room.anyGame'), value: ANY_GAME_VALUE },
    ...ONLINE_GAMES.map((game) => ({ label: t(`games.${game.slug}.title`), value: game.slug })),
  ];

  const announcement =
    stage === 'match'
      ? t('room.announceMatch')
      : stage === 'lobby' && state.phase === 'ready'
        ? t('room.announceLobby', { code: state.room.code })
        : '';

  const screen = ((): ReactNode => {
    if (state.phase === 'idle' && !isReturning) {
      return (
        <RoomEntry
          gameOptions={gameOptions}
          inviteCode={inviteCode}
          key={preferredGame}
          name={names[0] ?? ''}
          onCreate={createRoom}
          onFindOpponent={(gameSlug) => open({ gameSlug, name: nameForRoom(), role: 'match' })}
          onJoin={(code) => open({ code, name: nameForRoom(), role: 'guest' })}
          onNameChange={(name) => setName(0, name)}
          preferredGame={preferredGame}
        />
      );
    }

    if (isSearching) {
      return (
        <RoomSearch
          gameLabel={
            searchRequest.gameSlug
              ? t(`games.${searchRequest.gameSlug as GameSlug}.title`)
              : t('room.anyGame')
          }
          onCancel={leave}
          onCreateRoom={createRoom}
          playerName={searchRequest.name}
        />
      );
    }

    if (state.phase === 'connecting' || state.phase === 'idle') {
      return (
        <div className={styles.notice}>
          <div role="status">
            <Text size="lg" tone="muted">
              {openedRequest ? t('room.connecting') : t('room.returning')}
            </Text>
          </div>
          <Button icon="leave" onClick={leave} variant="secondary">
            {t('room.cancel')}
          </Button>
        </div>
      );
    }

    if (state.phase === 'failed' || state.phase === 'closed') {
      return (
        <div className={styles.notice}>
          <div role="alert">
            <Text size="lg">
              {state.phase === 'closed'
                ? t(state.cause === 'lost' ? 'room.lost' : 'room.closed')
                : t(`room.failed.${state.reason}`)}
            </Text>
          </div>
          <Button icon="back" onClick={leave} variant="secondary">
            {t('room.back')}
          </Button>
        </div>
      );
    }

    const gameSlug = state.match && state.room.gameSlug;
    if (gameSlug && getGame(gameSlug)) {
      return (
        <GameTemplate key={state.room.code} room={{ ...room, leave }} slug={gameSlug as GameSlug} />
      );
    }

    return (
      <RoomLobby
        isHost={state.isHost}
        localSeatId={state.localSeatId}
        onChooseGame={room.chooseGame}
        onLeave={leave}
        onStart={room.start}
        room={state.room}
      />
    );
  })();

  return (
    <div className={styles.stage} ref={stageRef} tabIndex={-1}>
      <div className="visuallyHidden" role="status">
        {announcement}
      </div>
      {screen}
    </div>
  );
}

RoomTemplate.displayName = 'RoomTemplate';

export default RoomTemplate;
