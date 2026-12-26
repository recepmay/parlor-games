'use client';

import { useEffect, useRef } from 'react';

import { useLater } from '@/libraries/hooks/browser/use-later';

/** Long enough to see the move before, short enough not to wait. */
const CPU_DELAY_MILLISECONDS = 600;

export interface CpuTurnOptions {
  isCpuTurn: boolean;
  /** Makes the computer's move. */
  onTurn: () => void;
  /** The position on the board. A new one starts a new turn, also when the computer goes again. */
  position: unknown;
}

/** Lets the computer move after a short pause, once for every position in which it is to move. */
export function useCpuTurn({ isCpuTurn, onTurn, position }: CpuTurnOptions) {
  const later = useLater();
  const latestOnTurn = useRef(onTurn);
  useEffect(() => {
    latestOnTurn.current = onTurn;
  });

  useEffect(() => {
    if (!isCpuTurn) return;

    return later(() => latestOnTurn.current(), CPU_DELAY_MILLISECONDS);
  }, [isCpuTurn, later, position]);
}
