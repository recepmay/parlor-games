'use client';

import { useEffect, useState } from 'react';

import type { ChatLine } from '@/components/molecules/chat-panel/chat-panel';
import type { GameChoice } from '@/libraries/utilities/room-session';
import type { Level } from '@/types/game';
import type { Room } from '@/types/room';

import ControlField from '@/components/atoms/control-field/control-field';
import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import InviteCard from '@/components/molecules/invite-card/invite-card';
import OnlineGamePicker from '@/components/molecules/online-game-picker/online-game-picker';
import SeatList from '@/components/molecules/seat-list/seat-list';
import RoomChat from '@/components/organisms/room-chat/room-chat';
import { getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { fitsPlayerCount, ONLINE_GAMES, seatRangeOf } from '@/libraries/utilities/online-games';
import { buildInviteLink } from '@/libraries/utilities/room-link';
import { DIFFICULTIES, LEVELS } from '@/types/game';

import styles from './room-lobby.module.scss';

/** After this long without an opponent, the person is told it may take a while. */
const SLOW_SEARCH_MILLISECONDS = 20_000;

export interface RoomLobbyProps {
  chatLines: readonly ChatLine[];
  isHost: boolean;
  /** True when the room was made by looking for an opponent: nobody picks a game or shares a link. */
  isLookingForOpponent: boolean;
  localSeatId: string;
  onChooseGame: (choice: GameChoice) => void;
  onLeave: () => void;
  onSendChat: (text: string) => boolean;
  onStart: () => void;
  room: Room;
}

/**
 * The room before a match: the code to share, who has come, and the game. The host picks the game
 * and starts it; everybody else watches the choice change and waits. The actions stay in a bar at
 * the bottom of the screen, so Start is never below a long list.
 */
function RoomLobby({
  chatLines,
  isHost,
  isLookingForOpponent,
  localSeatId,
  onChooseGame,
  onLeave,
  onSendChat,
  onStart,
  room,
}: RoomLobbyProps) {
  const { t } = useT();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSearchSlow, setIsSearchSlow] = useState(false);
  const playerCount = room.seats.length;
  const chosenGame = room.gameSlug === null ? undefined : getGame(room.gameSlug);
  const chosenRange = chosenGame ? seatRangeOf(chosenGame) : undefined;
  const canStart = isHost && chosenGame !== undefined && fitsPlayerCount(chosenGame, playerCount);
  const isPickerShown = isHost && (isPickerOpen || chosenGame === undefined);

  useEffect(() => {
    if (!isLookingForOpponent) return;
    const timer = setTimeout(() => setIsSearchSlow(true), SLOW_SEARCH_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [isLookingForOpponent]);

  const rangeLabel = (game: NonNullable<typeof chosenGame>) => {
    const { maxSeats, minSeats } = seatRangeOf(game);
    return maxSeats === minSeats
      ? t('room.playersExact', { count: minSeats })
      : t('room.playersRange', { max: maxSeats, min: minSeats });
  };

  // Only the seats the game needs are shown empty, so a room for six does not look like a long queue.
  const seatsNeeded = chosenRange?.minSeats ?? 2;
  const emptySeatCount = playerCount < room.capacity ? Math.max(seatsNeeded - playerCount, 1) : 0;

  const choose = (gameSlug: string, difficulty: Level) => {
    const game = getGame(gameSlug);
    if (!game) return;
    onChooseGame({ difficulty, gameSlug, ...seatRangeOf(game) });
    setIsPickerOpen(false);
  };

  const gameOptions = ONLINE_GAMES.map((game) => ({
    hint: rangeLabel(game),
    icon: game.icon,
    isUnavailable: playerCount > seatRangeOf(game).maxSeats,
    title: t(`games.${game.slug}.title`),
    value: game.slug,
  }));

  const statusText = (() => {
    if (isLookingForOpponent) return isSearchSlow ? t('room.searchingLong') : t('room.searching');
    if (!chosenGame || !chosenRange) {
      return isHost ? t('room.pickGame') : t('room.waitingForGamePick');
    }
    if (playerCount > chosenRange.maxSeats) {
      return isHost ? t('room.tooManyPlayers') : t('room.waitingForHost');
    }
    if (playerCount < chosenRange.minSeats) {
      return t('room.waitingForPlayers', { joined: playerCount, needed: chosenRange.minSeats });
    }
    return isHost ? t('room.readyToStart') : t('room.waitingForHost');
  })();

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <Heading as="h1" size="xl">
          {isLookingForOpponent ? t('room.searchingTitle') : t('room.lobbyTitle')}
        </Heading>
      </header>
      {!isLookingForOpponent && (
        <InviteCard
          code={room.code}
          codeLabel={t('room.codeLabel')}
          copiedLabel={t('room.copied')}
          copyLabel={t('room.copy')}
          link={buildInviteLink(window.location, room.code)}
          linkLabel={t('room.linkLabel')}
          qr={{
            hideLabel: t('room.qrHide'),
            imageLabel: t('room.qrImage'),
            showLabel: t('room.qrShow'),
          }}
          share={{ label: t('room.share'), text: t('room.shareText'), title: t('room.shareTitle') }}
        />
      )}
      <ControlField label={t('room.players')} labelId="room-players-label">
        <SeatList
          emptySeats={{ count: emptySeatCount, label: t('room.emptySeat') }}
          hostLabel={t('room.host')}
          hostSeatId={room.hostSeatId}
          label={t('room.players')}
          leftLabel={t('room.left')}
          localSeatId={localSeatId}
          seats={room.seats}
          youLabel={t('room.you')}
        />
      </ControlField>
      {!isLookingForOpponent && chosenGame && (
        <section aria-label={t('room.gameLabel')} className={styles.summary}>
          <Icon name={chosenGame.icon} size={32} />
          <div className={styles.summaryText}>
            <p className={styles.summaryTitle}>{t(`games.${chosenGame.slug}.title`)}</p>
            <p className={styles.summaryHint}>{rangeLabel(chosenGame)}</p>
          </div>
          {isHost && (
            <Button
              aria-expanded={isPickerShown}
              onClick={() => setIsPickerOpen((previous) => !previous)}
              size="sm"
              variant="secondary"
            >
              {t('room.change')}
            </Button>
          )}
        </section>
      )}
      {!isLookingForOpponent && isPickerShown && (
        <OnlineGamePicker
          label={t('room.gameLabel')}
          onChange={(gameSlug) => choose(gameSlug, room.difficulty)}
          options={gameOptions}
          value={room.gameSlug}
        />
      )}
      {isHost && chosenGame?.hasDifficulty && !isLookingForOpponent && (
        <SegmentedControl
          label={t('game.difficulty')}
          onChange={(difficulty) => choose(chosenGame.slug, difficulty)}
          options={(hasFiveLevels(chosenGame.slug) ? LEVELS : DIFFICULTIES).map((value) => ({
            label: t(`difficulty.${value}`),
            value,
          }))}
          value={room.difficulty}
        />
      )}
      <RoomChat lines={chatLines} onSend={onSendChat} />
      <div className={styles.actionBar}>
        <div role="status">
          <Text tone="muted">{statusText}</Text>
        </div>
        <div className={styles.actions}>
          {isHost && !isLookingForOpponent && (
            <Button disabled={!canStart} icon="play" onClick={onStart} variant="start">
              {t('room.start')}
            </Button>
          )}
          <Button icon="leave" onClick={onLeave} variant="secondary">
            {isLookingForOpponent ? t('room.cancel') : t('room.leave')}
          </Button>
        </div>
      </div>
    </div>
  );
}

RoomLobby.displayName = 'RoomLobby';

export default RoomLobby;
