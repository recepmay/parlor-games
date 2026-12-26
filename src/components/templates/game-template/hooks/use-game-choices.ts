'use client';

import { useState } from 'react';

import { type GameMeta, type GameSlug } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGamePreference } from '@/libraries/hooks/progress/use-game-preference';
import { usePlayerNames } from '@/libraries/hooks/progress/use-player-names';
import {
  clampPartySize,
  createRoster,
  MAX_PARTY_PLAYERS,
  MIN_PARTY_PLAYERS,
} from '@/libraries/utilities/game/roster';
import { isDifficulty, type Level, type PlayMode } from '@/types/game';

import type { FixedRun } from '../fixed-run';

const DEFAULT_LEVEL: Level = 'medium';

interface GameChoicesOptions {
  fixedRun?: FixedRun;
  isInRoom: boolean;
  meta?: GameMeta;
  slug: GameSlug;
}

/**
 * How the game is played: the level, the mode and the people at the table. The last choices are
 * remembered per game. In a room and in a fixed run they were already made somewhere else.
 */
export function useGameChoices({ fixedRun, isInRoom, meta, slug }: GameChoicesOptions) {
  const { t } = useT();
  const { preference, savePreference } = useGamePreference(slug);
  const { names, setName } = usePlayerNames();
  const [partySize, setPartySize] = useState(MIN_PARTY_PLAYERS);

  const savedLevel = preference.difficulty;

  const canUseSavedLevel =
    savedLevel !== undefined && (hasFiveLevels(slug) || isDifficulty(savedLevel));

  const difficulty = fixedRun?.difficulty ?? (canUseSavedLevel ? savedLevel : DEFAULT_LEVEL);

  const chooseMode = (): PlayMode => {
    if (isInRoom) return 'online';

    if (fixedRun) {
      if (!fixedRun.match) return 'solo';

      return fixedRun.match.online ? 'online' : 'local';
    }

    // A saved mode that the game no longer has is ignored. Without one a game starts in the first
    // mode it lists, which is `cpu` for every game that has a CPU opponent.
    const savedMode = meta?.modes.find((value) => value === preference.mode && value !== 'online');

    return savedMode ?? meta?.modes[0] ?? 'cpu';
  };

  const mode = chooseMode();

  const localRoster = createRoster({
    humanCount: clampPartySize(partySize, meta?.maxPlayers ?? MAX_PARTY_PLAYERS),
    mode,
    nameFor: (position) =>
      position < 0 ? t('common.cpu') : t('players.defaultName', { number: position + 1 }),
    names,
  });

  return {
    difficulty,
    mode,
    names,
    roster: fixedRun?.match?.roster ?? localRoster,
    saveLevel: (level: Level) => savePreference({ difficulty: level }),
    saveMode: (nextMode: PlayMode) => savePreference({ mode: nextMode }),
    setName,
    setPartySize,
  };
}
