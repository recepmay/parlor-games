'use client';

import { createContext } from 'react';

/**
 * Where a game's score board is rendered. The game template provides a panel above the game here,
 * so the score reads as a header of its own instead of part of the playing field. Without a
 * provider, the score board renders in place.
 */
export const ScorePanelContext = createContext<HTMLElement | null>(null);
