import { useRef } from 'react';

import { type ColorSpec, prepareContext, readCssColors } from '@/libraries/utilities/canvas';

/**
 * What a canvas game needs to draw: the canvas to give to `ArcadeCanvas`, and `prepare`, which
 * returns the scaled 2D context with the theme's colours, or null where there is no canvas to draw on.
 * The colours are read once, the first time the game draws.
 */
export function useCanvasDrawing<Palette extends Record<string, ColorSpec>>(
  colorSpec: Palette,
  scale: number
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Record<keyof Palette, string>>(null);

  const prepare = () => {
    const context = prepareContext(canvasRef.current, scale);
    palette.current ??= readCssColors(colorSpec);
    return context ? { colors: palette.current, context } : null;
  };

  return { canvasRef, prepare };
}
