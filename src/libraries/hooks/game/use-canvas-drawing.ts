import { useRef } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  type ColorSpec,
  prepareContext,
  readCssColors,
} from '@/libraries/utilities/browser/canvas';
import { PALETTE_KEY } from '@/libraries/utilities/browser/theme';

/**
 * What a canvas game needs to draw: the canvas to give to `ArcadeCanvas`, and `prepare`, which
 * returns the scaled 2D context with the theme's colours, or null where there is no canvas to draw on.
 * The colours are read the first time the game draws, and again after the palette has changed.
 */
export function useCanvasDrawing<Palette extends Record<string, ColorSpec>>(
  colorSpec: Palette,
  scale: number
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Record<keyof Palette, string>>(null);
  const paletteName = useRef<string | undefined>(undefined);
  // Draws the game again in its new colours, also while it waits to be started.
  useStoredText(PALETTE_KEY);

  const prepare = () => {
    const context = prepareContext(canvasRef.current, scale);
    const currentName = document.documentElement.dataset.palette;

    if (palette.current === null || paletteName.current !== currentName) {
      palette.current = readCssColors(colorSpec, canvasRef.current);
      paletteName.current = currentName;
    }

    return context ? { colors: palette.current, context } : null;
  };

  return { canvasRef, prepare };
}
