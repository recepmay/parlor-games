// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useCanvasDrawing } from './use-canvas-drawing';

const COLORS = { sky: ['--test-sky-colour', '#123456'] } as const;

describe('useCanvasDrawing', () => {
  it('has nothing to draw on until a canvas is attached', () => {
    const { result } = renderHook(() => useCanvasDrawing(COLORS, 2));

    expect(result.current.prepare()).toBeNull();
  });

  it('gives the scaled context and the theme colours once a canvas is attached', () => {
    const { result } = renderHook(() => useCanvasDrawing(COLORS, 2));
    const canvas = document.createElement('canvas');
    const setTransform = vi.fn();
    canvas.getContext = vi.fn(() => ({ setTransform })) as unknown as typeof canvas.getContext;
    result.current.canvasRef.current = canvas;

    const scene = result.current.prepare();

    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(scene?.colors.sky).toBe('#123456');
  });
});
