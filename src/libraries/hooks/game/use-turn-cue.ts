'use client';

import { useContext, useEffect } from 'react';

import { useT } from '@/libraries/contexts/i18n-context';
import { TurnListenerContext } from '@/libraries/contexts/turn-listener-context';
import { useTabAlert } from '@/libraries/hooks/online/use-tab-alert';
import { playSound } from '@/libraries/utilities/browser/sounds';

/**
 * Online, the other person can take a while, so people look at something else. When their turn comes
 * the tab says so, and there is a sound for those who have switched the sounds on. `isMyTurn` should only be true in a match that is still being played.
 */
export function useTurnCue(isMyTurn: boolean) {
  const { t } = useT();
  const tellListener = useContext(TurnListenerContext);
  useEffect(() => tellListener?.(isMyTurn), [isMyTurn, tellListener]);
  useTabAlert(isMyTurn ? t('room.yourMove') : null);
  useEffect(() => {
    if (isMyTurn) playSound('move');
  }, [isMyTurn]);
}
