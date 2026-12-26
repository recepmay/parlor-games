'use client';

import { useSyncExternalStore } from 'react';

import {
  type Look,
  PALETTE_KEY,
  paletteFrom,
  subscribeToDevice,
  type Theme,
  THEME_KEY,
  type ThemeChoice,
  themeChoiceFrom,
  themeOf,
} from '@/libraries/utilities/browser/theme';

import { useStoredText } from './use-stored-text';

/** The colours and the brightness that were chosen, and the brightness that comes from it now. */
export function useLook(): Look & { choice: ThemeChoice } {
  const choice = themeChoiceFrom(useStoredText(THEME_KEY));
  const palette = paletteFrom(useStoredText(PALETTE_KEY));

  const theme = useSyncExternalStore<Theme>(
    subscribeToDevice,
    () => themeOf(choice),
    () => 'dark'
  );

  return { choice, palette, theme };
}
