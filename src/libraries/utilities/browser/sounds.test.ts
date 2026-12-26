// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isSoundOn, playSound, switchSound } from './sounds';

const oscillatorStarts = vi.fn();

class AudioContextStub {
  currentTime = 0;
  destination = {};
  createGain() {
    return {
      connect: () => undefined,
      gain: { exponentialRampToValueAtTime: vi.fn(), setValueAtTime: vi.fn() },
    };
  }
  createOscillator() {
    return {
      connect: (next: unknown) => next,
      frequency: { value: 0 },
      start: oscillatorStarts,
      stop: vi.fn(),
      type: 'sine',
    };
  }
  resume() {
    return Promise.resolve();
  }
}

beforeEach(() => {
  localStorage.clear();
  oscillatorStarts.mockClear();
  vi.stubGlobal('AudioContext', AudioContextStub);
});

afterEach(() => vi.unstubAllGlobals());

describe('sounds', () => {
  it('are off until somebody asks for them', () => {
    expect(isSoundOn()).toBe(false);
    playSound('win');
    expect(oscillatorStarts).not.toHaveBeenCalled();
  });

  it('can be switched on, which can be heard at once, and off again', () => {
    switchSound(true);
    expect(isSoundOn()).toBe(true);
    expect(oscillatorStarts).toHaveBeenCalled();

    switchSound(false);
    oscillatorStarts.mockClear();
    playSound('win');
    expect(oscillatorStarts).not.toHaveBeenCalled();
  });

  it('never stop a game in a browser without them', () => {
    vi.stubGlobal('AudioContext', undefined);
    switchSound(true);
    expect(() => playSound('win')).not.toThrow();
  });
});
