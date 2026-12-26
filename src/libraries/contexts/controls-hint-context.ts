'use client';

import { createContext } from 'react';

/** How a game is controlled, in a few words: with a keyboard and mouse, and on a touch screen. */
export interface ControlsHint {
  keys: string;
  touch: string;
}

/** Shown by the start button, where a new player looks before the first run. */
export const ControlsHintContext = createContext<ControlsHint | null>(null);
