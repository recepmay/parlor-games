import { describe, expect, it } from 'vitest';

import { createRateLimiter } from './rate-limiter';

describe('createRateLimiter', () => {
  it('allows up to the limit and then refuses', () => {
    let time = 0;
    const limiter = createRateLimiter(2, 1000, () => time);

    expect([limiter.tryTake(), limiter.tryTake(), limiter.tryTake()]).toEqual([true, true, false]);
    time = 500;
    expect(limiter.tryTake()).toBe(false);
  });

  it('allows again once the window has passed', () => {
    let time = 0;
    const limiter = createRateLimiter(1, 1000, () => time);
    limiter.tryTake();
    time = 1000;

    expect(limiter.tryTake()).toBe(true);
  });
});
