// @vitest-environment jsdom
import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollKeyGuard } from './use-scroll-key-guard';

const press = (key: string, target: Element | Window = document.body, isRepeat = false) =>
  // `fireEvent` returns false when something prevented what the key does in the browser.
  !fireEvent.keyDown(target, { key, repeat: isRepeat });

describe('useScrollKeyGuard', () => {
  let isGameListening = true;

  const game = (event: KeyboardEvent) => {
    if (isGameListening && event.key === ' ') event.preventDefault();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    isGameListening = true;
    renderHook(() => useScrollKeyGuard());
    window.addEventListener('keydown', game);
  });
  afterEach(() => {
    window.removeEventListener('keydown', game);
    vi.useRealTimers();
  });

  const pressInGameAndCrash = () => {
    press(' ');
    vi.advanceTimersByTime(1);
    isGameListening = false;
  };

  it('leaves keys alone as long as no game uses any', () => {
    isGameListening = false;

    expect(press(' ')).toBe(false);
  });

  it('stops the page from scrolling right after a game that used the key has ended', () => {
    pressInGameAndCrash();

    expect(press(' ')).toBe(true);
    expect(press('ArrowDown')).toBe(true);
  });

  it('gives the keys back to the page after a moment', () => {
    pressInGameAndCrash();
    vi.advanceTimersByTime(2500);

    expect(press(' ')).toBe(false);
  });

  it('never takes a key from a button', () => {
    const button = document.body.appendChild(document.createElement('button'));
    pressInGameAndCrash();

    expect(press(' ', button)).toBe(false);
    button.remove();
  });

  it('ignores a key that is still held from the game', () => {
    pressInGameAndCrash();
    vi.advanceTimersByTime(5000);

    expect(press(' ', document.body, true)).toBe(true);
  });
});
