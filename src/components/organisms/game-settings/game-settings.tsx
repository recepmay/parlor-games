'use client';

import type { ReactNode } from 'react';

import Link from 'next/link';

import type { GameRecord } from '@/libraries/hooks/progress/use-record';
import type { Roster } from '@/types/players';

import Badge from '@/components/atoms/badge/badge';
import ControlField from '@/components/atoms/control-field/control-field';
import Icon from '@/components/atoms/icon/icon';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StarRow from '@/components/atoms/star-row/star-row';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import GameStats from '@/components/molecules/game-stats/game-stats';
import PlayerModePicker from '@/components/molecules/player-mode-picker/player-mode-picker';
import RosterSettings from '@/components/molecules/roster-settings/roster-settings';
import SettingsFold from '@/components/molecules/settings-fold/settings-fold';
import BestTimes from '@/components/organisms/best-times/best-times';
import { collectionHref, collectionOf } from '@/libraries/constants/collections';
import { type GameMeta, type GameSlug, hasLevels } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useCurrentDay } from '@/libraries/hooks/browser/use-today';
import { usePoints } from '@/libraries/hooks/progress/use-points';
import { useStars } from '@/libraries/hooks/progress/use-stars';
import { MAX_PARTY_PLAYERS, MIN_PARTY_PLAYERS } from '@/libraries/utilities/game/roster';
import { onlineRoomHref } from '@/libraries/utilities/online/room-link';
import { ACTIVITY_KEY, parseActivity, winRowOf } from '@/libraries/utilities/progress/activity';
import { hasGridSizes, isPaidOut, winValue } from '@/libraries/utilities/progress/points';
import { canHaveStars, MAX_STARS } from '@/libraries/utilities/progress/stars';
import { DIFFICULTIES, type Level, LEVELS, type PlayMode } from '@/types/game';

import styles from './game-settings.module.scss';

export interface GameSettingsProps {
  difficulty: Level;
  game: GameMeta;
  mode: PlayMode;
  /** The names people typed, by position. Empty where the default name is used. */
  names: readonly string[];
  onDifficultyChange: (difficulty: Level) => void;
  onModeChange: (mode: PlayMode) => void;
  onNameChange: (position: number, name: string) => void;
  onPartySizeChange: (size: number) => void;
  onRestart: () => void;
  record: GameRecord;
  roster: Roster;
  /** Receives the place where a game draws its own settings, such as the size of a maze. */
  slotRef: (element: HTMLElement | null) => void;
  /** In place of the record, when people share this device. */
  tableScore?: ReactNode;
}

/** Everything a person can choose before and during a game on this device, and their record. */
function GameSettings({
  difficulty,
  game,
  mode,
  names,
  onDifficultyChange,
  onModeChange,
  onNameChange,
  onPartySizeChange,
  onRestart,
  record,
  roster,
  slotRef,
  tableScore,
}: GameSettingsProps) {
  const { t } = useT();
  const isShared = mode === 'local' || mode === 'party';
  // Playing online is started from the room page, so it is not one of the modes picked here.
  const localModes = game.modes.filter((value) => value !== 'online');

  // Two people playing each other have no use for a difficulty, unless it changes the rules.
  const hasDifficultyPicker =
    hasLevels(game, mode) &&
    (!isShared || game.scoreRanking !== undefined || game.difficultyInLocal === true);

  const summary = [t(`modes.${mode}`), hasDifficultyPicker && t(`difficulty.${difficulty}`)]
    .filter(Boolean)
    .join(' · ');

  return (
    <SettingsFold summary={summary} title={t('game.settings')}>
      <div className={styles.toolbar}>
        <ControlField label={t('game.category')}>
          {/* Leads to all games of this category. */}
          <Link className={styles.categoryLink} href={collectionHref(collectionOf(game.category))}>
            <Badge category={game.category}>{t(`categories.${game.category}`)}</Badge>
          </Link>
        </ControlField>

        {localModes.length > 1 && (
          <PlayerModePicker
            label={t('game.mode')}
            onChange={onModeChange}
            options={localModes.map((value) => ({
              hint: t(`modeHints.${value}`),
              label: t(`modes.${value}`),
              mode: value,
            }))}
            value={mode}
          />
        )}

        {game.modes.includes('online') && (
          <ButtonLink
            fullWidth
            href={onlineRoomHref(game.slug)}
            icon="mode-online"
            size="sm"
            variant="accent"
          >
            {t('room.playOnline')}
          </ButtonLink>
        )}

        {isShared && (
          <RosterSettings
            count={roster.length}
            countLabel={t('players.count')}
            isCountEditable={mode === 'party'}
            maximum={Math.max(game.maxPlayers ?? MAX_PARTY_PLAYERS, MIN_PARTY_PLAYERS)}
            minimum={MIN_PARTY_PLAYERS}
            nameFieldLabel={(position) => t('players.nameField', { number: position + 1 })}
            nameFor={(position) => t('players.defaultName', { number: position + 1 })}
            names={names}
            namesLabel={t('players.names')}
            onCountChange={onPartySizeChange}
            onNameChange={onNameChange}
          />
        )}

        {hasDifficultyPicker && (
          <SegmentedControl
            label={t('game.difficulty')}
            onChange={onDifficultyChange}
            options={(hasFiveLevels(game.slug) ? LEVELS : DIFFICULTIES).map((value) => ({
              label: t(`difficulty.${value}`),
              value,
            }))}
            value={difficulty}
          />
        )}

        {!isShared && (
          <WinWorth level={hasLevels(game, mode) ? difficulty : null} slug={game.slug} />
        )}
      </div>

      <div className={styles.slot} ref={slotRef} />

      <Button fullWidth icon="restart" onClick={onRestart} variant="restart">
        {t('game.restart')}
      </Button>

      {tableScore && <ControlField label={t('tableScore.title')}>{tableScore}</ControlField>}

      {!isShared && (
        <ControlField label={t('game.stats')}>
          <GameStats
            labels={{
              draw: t('game.statDrawn'),
              lose: t('game.statLost'),
              win: t('game.statWon'),
            }}
            record={record}
          />

          <WinRate record={record} slug={game.slug} />

          <BestTimes
            className={styles.winRate}
            level={hasLevels(game, mode) ? difficulty : undefined}
            slug={game.slug}
          />

          {canHaveStars(game) && <StarGoal hasLevels={hasLevels(game, mode)} slug={game.slug} />}
        </ControlField>
      )}
    </SettingsFold>
  );
}

/** Which star comes next, by the number there already is. */
const NEXT_STAR_STEPS = ['first', 'second', 'third'] as const;

/** The stars of the game, and what brings the next one. */
function StarGoal({ hasLevels: isByLevel, slug }: { hasLevels: boolean; slug: GameSlug }) {
  const { t } = useT();
  const count = useStars(slug);
  const step = NEXT_STAR_STEPS[count];
  const goal = step ? t(`stars.${isByLevel ? 'byLevel' : 'byWins'}.${step}`) : t('stars.complete');

  return (
    <p className={styles.stars}>
      <StarRow
        className={styles.starRow}
        count={count}
        label={t('stars.count', { count, total: MAX_STARS })}
        size={18}
      />

      {goal}
    </p>
  );
}

/** The share of matches won, and wins one after another. */
function WinRate({ record, slug }: { record: GameRecord; slug: GameSlug }) {
  const { t } = useT();
  const { best, now } = winRowOf(parseActivity(useStoredText(ACTIVITY_KEY)), slug);
  const played = record.win + record.lose + record.draw;
  if (played === 0) return null;

  return (
    <p className={styles.winRate}>
      {t('game.winRate', { percent: Math.round((record.win / played) * 100) })}

      {best > 1 && ` ${t('game.winRow', { best, now })}`}
    </p>
  );
}

/** What a win brings on the chosen level, so that the level is a real choice. */
function WinWorth({ level, slug }: { level: Level | null; slug: GameSlug }) {
  const { t } = useT();
  const { ledger } = usePoints();
  const today = useCurrentDay();
  const count = winValue({ level, slug });
  const worthKey = hasGridSizes(slug) ? 'points.worthBySize' : 'points.worth';

  return (
    <p className={styles.worth}>
      <Icon name="trophy" size={18} />

      {isPaidOut(ledger, slug, today) ? t('points.paidOut') : t(worthKey, { count })}
    </p>
  );
}

GameSettings.displayName = 'GameSettings';

export default GameSettings;
