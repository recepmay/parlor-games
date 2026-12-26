'use client';

import { createContext } from 'react';

/**
 * Told whether it is the turn of the person on this device, by every game that is played move by
 * move against somebody elsewhere. Only a page that has to act on it provides a listener.
 */
export const TurnListenerContext = createContext<((isMyTurn: boolean) => void) | null>(null);
