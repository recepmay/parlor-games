'use client';

import { createContext } from 'react';

/**
 * Where a game's own settings (maze size, category, ...) are rendered. The game template provides a
 * slot in its left column here when it uses the two-column layout; every `GameSettings` inside a game
 * lands in that slot without the game knowing about it. Without a provider, settings render in place.
 */
export const SettingsPanelContext = createContext<HTMLElement | null>(null);
