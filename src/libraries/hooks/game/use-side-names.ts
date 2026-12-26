'use client';

import type { Player } from '@/libraries/utilities/game/two-player';
import type { Roster } from '@/types/players';

import { useT } from '@/libraries/contexts/i18n-context';

export interface SideNamesOptions {
  isAgainstCpu: boolean;
  players: Roster;
}

/**
 * What to call the two sides of a turn game: "You" and "CPU" against the computer, and otherwise
 * the names people typed, on one device or in a room.
 */
export function useSideNames({ isAgainstCpu, players }: SideNamesOptions): Record<Player, string> {
  const { t } = useT();
  if (isAgainstCpu) return { 1: t('common.you'), 2: t('common.cpu') };

  return {
    1: players[0]?.name || t('common.player1'),
    2: players[1]?.name || t('common.player2'),
  };
}
