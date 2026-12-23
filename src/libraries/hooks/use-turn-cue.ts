'use client';

import { useEffect } from 'react';

import { useT } from '@/libraries/contexts/i18n-context';
import { playSound } from '@/libraries/utilities/sounds';

import { useTabAlert } from './use-tab-alert';

/**
 * Online, the other person can take a while, so people look at something else. When their turn comes
 * the tab says so, and there is a sound for those who have switched the sounds on. `isMyTurn` should only be true in a match that is still being played.
 */
export function useTurnCue(isMyTurn: boolean) {
  const { t } = useT();
  useTabAlert(isMyTurn ? t('room.yourMove') : null);
  useEffect(() => {
    if (isMyTurn) playSound('move');
  }, [isMyTurn]);
}
