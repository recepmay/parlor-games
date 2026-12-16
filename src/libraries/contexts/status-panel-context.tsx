'use client';

import { createContext } from 'react';

/**
 * Where status messages are rendered. The game template provides its round-info panel here,
 * so every `StatusLine` inside a game lands in that panel without the game knowing about it.
 * Without a provider, status lines render in place.
 */
export const StatusPanelContext = createContext<HTMLElement | null>(null);
