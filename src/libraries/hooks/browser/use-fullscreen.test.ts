// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFullscreen } from './use-fullscreen';

const setOnDocument = (key: string, value: unknown) =>
  Object.defineProperty(document, key, { configurable: true, value });

describe('useFullscreen', () => {
  afterEach(() => {
    setOnDocument('fullscreenElement', null);
    setOnDocument('fullscreenEnabled', undefined);
  });

  it('is not offered where the browser cannot do it', () => {
    expect(renderHook(() => useFullscreen()).result.current.isSupported).toBe(false);
  });

  it('opens, and closes again when the game is left', () => {
    const request = vi.fn(async () => undefined);
    const exit = vi.fn(async () => undefined);
    setOnDocument('fullscreenEnabled', true);
    setOnDocument('exitFullscreen', exit);
    document.documentElement.requestFullscreen = request;

    const { result, unmount } = renderHook(() => useFullscreen());
    act(() => result.current.toggle());
    expect(request).toHaveBeenCalledOnce();

    act(() => {
      setOnDocument('fullscreenElement', document.documentElement);
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(result.current.isFullscreen).toBe(true);
    unmount();
    expect(exit).toHaveBeenCalledOnce();
  });
});
