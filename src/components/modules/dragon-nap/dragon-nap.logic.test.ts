import { describe, expect, it } from 'vitest';

import { type DragonState, GRACE_MS, isCaught, stepDragon, WARNING_MS } from './dragon-nap.logic';

const dragon = (phase: DragonState['phase'], elapsed = 0, duration = 1000): DragonState => ({
  duration,
  elapsed,
  phase,
});

describe('dragon rules', () => {
  it('cycles sleeping → warning → watching → sleeping', () => {
    let state = dragon('sleeping', 0, 100);
    state = stepDragon(state, 100, 'medium');
    expect(state.phase).toBe('warning');
    expect(state.duration).toBe(WARNING_MS.medium);
    state = stepDragon(state, WARNING_MS.medium, 'medium');
    expect(state.phase).toBe('watching');
    state = stepDragon(state, state.duration, 'medium');
    expect(state.phase).toBe('sleeping');
  });

  it('carries leftover time into the next phase', () => {
    const state = stepDragon(dragon('sleeping', 0, 100), 130, 'hard');
    expect(state.phase).toBe('warning');
    expect(state.elapsed).toBe(30);
  });

  it('only catches runners who move while the eyes are open', () => {
    expect(isCaught(dragon('sleeping', 500), true)).toBe(false);
    expect(isCaught(dragon('warning', 500), true)).toBe(false);
    expect(isCaught(dragon('watching', GRACE_MS + 10), true)).toBe(true);
    expect(isCaught(dragon('watching', GRACE_MS + 10), false)).toBe(false);
  });

  it('forgives movement in the first moments after the eyes open', () => {
    expect(isCaught(dragon('watching', GRACE_MS - 10), true)).toBe(false);
  });

  it('gives harder levels a shorter warning', () => {
    expect(WARNING_MS.hard).toBeLessThan(WARNING_MS.medium);
    expect(WARNING_MS.medium).toBeLessThan(WARNING_MS.easy);
  });
});
