'use client';

import { useState } from 'react';

import type { GameChoice } from '@/libraries/utilities/online/room-session';
import type { Level } from '@/types/game';
import type { Room, RoomSeat } from '@/types/room';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import InviteCard from '@/components/molecules/invite-card/invite-card';
import OnlineGamePicker from '@/components/molecules/online-game-picker/online-game-picker';
import SeatList from '@/components/molecules/seat-list/seat-list';
import { getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import {
  canBeWatched,
  fitsPlayerCount,
  ONLINE_GAMES,
  seatRangeOf,
} from '@/libraries/utilities/online/online-games';
import { buildInviteLink } from '@/libraries/utilities/online/room-link';
import { isPresent, lineUp } from '@/libraries/utilities/online/room-seats';
import { DIFFICULTIES, LEVELS } from '@/types/game';

import styles from './room-lobby.module.scss';

const listNames = (seats: readonly RoomSeat[]) => seats.map((seat) => seat.name).join(', ');

export interface RoomLobbyProps {
  isHost: boolean;
  localSeatId: string;
  onChooseGame: (choice: GameChoice) => void;
  onLeave: () => void;
  onStart: () => void;
  room: Room;
}

/**
 * The room before a match, in the order things happen: send the invite, see who has come, check the
 * game, start. The host picks the game; everybody else sees the choice and waits.
 */
function RoomLobby({ isHost, localSeatId, onChooseGame, onLeave, onStart, room }: RoomLobbyProps) {
  const { t } = useT();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const playerCount = room.seats.filter(isPresent).length;
  const isRoomFull = room.seats.length >= room.capacity;
  const chosenGame = room.gameSlug === null ? undefined : getGame(room.gameSlug);
  const chosenRange = chosenGame ? seatRangeOf(chosenGame) : undefined;
  // With more people than the game has places for, the others watch.
  const { players, watchers } = lineUp(room);

  const hasTooManyPlayers =
    chosenGame !== undefined && watchers.length > 0 && !canBeWatched(chosenGame);

  const canStart =
    isHost &&
    chosenGame !== undefined &&
    fitsPlayerCount(chosenGame, players.length) &&
    !hasTooManyPlayers;

  // Two people playing each other have no use for a difficulty, unless it changes the rules.
  const hasDifficultyPicker =
    isHost &&
    chosenGame?.hasDifficulty === true &&
    (chosenGame.scoreRanking !== undefined || chosenGame.difficultyInLocal === true);

  const isPickerShown = isHost && (isPickerOpen || chosenGame === undefined);

  const rangeLabel = (game: NonNullable<typeof chosenGame>) => {
    const { maxSeats, minSeats } = seatRangeOf(game);

    return maxSeats === minSeats
      ? t('room.playersExact', { count: minSeats })
      : t('room.playersRange', { max: maxSeats, min: minSeats });
  };

  const choose = (gameSlug: string, difficulty: Level) => {
    const game = getGame(gameSlug);
    if (!game) return;
    onChooseGame({ difficulty, gameSlug, ...seatRangeOf(game) });
    setIsPickerOpen(false);
  };

  const gameOptions = ONLINE_GAMES.map((game) => ({
    hint: rangeLabel(game),
    icon: game.icon,
    isUnavailable: playerCount > seatRangeOf(game).maxSeats && !canBeWatched(game),
    title: t(`games.${game.slug}.title`),
    value: game.slug,
  }));

  const statusText = (() => {
    if (!chosenGame || !chosenRange) {
      return isHost ? t('room.pickGame') : t('room.waitingForGamePick');
    }

    if (hasTooManyPlayers) {
      return isHost ? t('room.tooManyPlayers') : t('room.waitingForHost');
    }

    if (watchers.length > 0) {
      return t('room.lineUp', { players: listNames(players), watchers: listNames(watchers) });
    }

    if (playerCount < chosenRange.minSeats) return t('room.waitingForFriend');

    return isHost ? t('room.readyToStart') : t('room.waitingForHost');
  })();

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t('room.lobbyTitle')}
      </Heading>

      {/* A full room has nobody left to invite. */}
      {!isRoomFull && (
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

      <SeatList
        awayLabel={t('room.away')}
        emptySeats={playerCount < 2 ? { count: 1, label: t('room.emptySeat') } : undefined}
        hostLabel={t('room.host')}
        hostSeatId={room.hostSeatId}
        label={t('room.players')}
        leftLabel={t('room.left')}
        localSeatId={localSeatId}
        seats={room.seats}
        youLabel={t('room.you')}
      />

      <section aria-label={t('room.gameLabel')} className={styles.game}>
        {chosenGame && (
          <div className={styles.summary}>
            <Icon name={chosenGame.icon} size={28} />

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
          </div>
        )}

        {isPickerShown && (
          <OnlineGamePicker
            label={t('room.pickerLabel')}
            onChange={(gameSlug) => choose(gameSlug, room.difficulty)}
            options={gameOptions}
            value={room.gameSlug}
          />
        )}

        {hasDifficultyPicker && !isPickerShown && (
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
      </section>

      <div className={styles.actions}>
        <div role="status">
          <Text align="center" tone="muted">
            {statusText}
          </Text>
        </div>

        {isHost && (
          <Button disabled={!canStart} fullWidth onClick={onStart} size="lg" variant="start">
            {t('room.start')}
          </Button>
        )}

        <Button onClick={onLeave} size="sm" variant="ghost">
          {t('room.leave')}
        </Button>
      </div>
    </div>
  );
}

RoomLobby.displayName = 'RoomLobby';

export default RoomLobby;
