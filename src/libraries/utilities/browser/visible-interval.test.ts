// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { startVisibleInterval } from './visible-interval';

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('ticks while the tab is in view, waits while it is hidden, and stops', () => {
  const isHidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const onTick = vi.fn();
  const stop = startVisibleInterval(onTick, 1000);

  vi.advanceTimersByTime(2000);
  expect(onTick).toHaveBeenCalledTimes(2);

  isHidden.mockReturnValue(true);
  vi.advanceTimersByTime(5000);
  expect(onTick).toHaveBeenCalledTimes(2);

  isHidden.mockReturnValue(false);
  vi.advanceTimersByTime(1000);
  expect(onTick).toHaveBeenCalledTimes(3);

  stop();
  vi.advanceTimersByTime(5000);
  expect(onTick).toHaveBeenCalledTimes(3);
});
