'use client';

import Link from 'next/link';

import type { GameMeta } from '@/libraries/constants/games';
import type { GameRecord } from '@/libraries/hooks/use-record';
import type { Roster } from '@/types/players';

import Badge from '@/components/atoms/badge/badge';
import ControlField from '@/components/atoms/control-field/control-field';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import GameStats from '@/components/molecules/game-stats/game-stats';
import PlayerModePicker from '@/components/molecules/player-mode-picker/player-mode-picker';
import RosterSettings from '@/components/molecules/roster-settings/roster-settings';
import SettingsFold from '@/components/molecules/settings-fold/settings-fold';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { onlineRoomHref } from '@/libraries/utilities/room-link';
import { MAX_PARTY_PLAYERS, MIN_PARTY_PLAYERS } from '@/libraries/utilities/roster';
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
}: GameSettingsProps) {
  const { t } = useT();
  const isShared = mode === 'local' || mode === 'party';
  // Playing online is started from the room page, so it is not one of the modes picked here.
  const localModes = game.modes.filter((value) => value !== 'online');
  // Two people playing each other have no use for a difficulty, unless it changes the rules.
  const hasDifficultyPicker =
    game.hasDifficulty &&
    (!isShared || game.scoreRanking !== undefined || game.difficultyInLocal === true);
  const summary = [t(`modes.${mode}`), hasDifficultyPicker && t(`difficulty.${difficulty}`)]
    .filter(Boolean)
    .join(' · ');

  return (
    <SettingsFold summary={summary} title={t('game.settings')}>
      <div className={styles.toolbar}>
        <ControlField label={t('game.category')}>
          {/* Opens the catalog with this category's filter already selected. */}
          <Link className={styles.categoryLink} href={`/?category=${game.category}#games`}>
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
      </div>
      <div className={styles.slot} ref={slotRef} />
      <Button fullWidth icon="restart" onClick={onRestart} variant="restart">
        {t('game.restart')}
      </Button>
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
        </ControlField>
      )}
    </SettingsFold>
  );
}

GameSettings.displayName = 'GameSettings';

export default GameSettings;
