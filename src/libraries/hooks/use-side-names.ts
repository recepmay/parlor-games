'use client';

import type { Player } from '@/libraries/utilities/two-player';
import type { Roster } from '@/types/players';

import { useT } from '@/libraries/contexts/i18n-context';

export interface SideNamesOptions {
  isAgainstCpu: boolean;
  isOnline: boolean;
  players: Roster;
}

/**
 * What to call the two sides of a turn game: "You" and "CPU" against the computer, the names people
 * gave the room when online, and "Player 1" and "Player 2" on one device.
 */
export function useSideNames({
  isAgainstCpu,
  isOnline,
  players,
}: SideNamesOptions): Record<Player, string> {
  const { t } = useT();
  if (isAgainstCpu) return { 1: t('common.you'), 2: t('common.cpu') };
  return {
    1: (isOnline && players[0]?.name) || t('common.player1'),
    2: (isOnline && players[1]?.name) || t('common.player2'),
  };
}
