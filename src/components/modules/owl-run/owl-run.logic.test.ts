import { describe, expect, it } from 'vitest';

import { GRACE_MS, isCaught, type OwlState, stepOwl, WARNING_MS } from './owl-run.logic';

const owl = (phase: OwlState['phase'], elapsed = 0, duration = 1000): OwlState => ({
  duration,
  elapsed,
  phase,
});

describe('owl rules', () => {
  it('cycles sleeping → warning → watching → sleeping', () => {
    let state = owl('sleeping', 0, 100);
    state = stepOwl(state, 100, 'medium');
    expect(state.phase).toBe('warning');
    expect(state.duration).toBe(WARNING_MS.medium);
    state = stepOwl(state, WARNING_MS.medium, 'medium');
    expect(state.phase).toBe('watching');
    state = stepOwl(state, state.duration, 'medium');
    expect(state.phase).toBe('sleeping');
  });

  it('carries leftover time into the next phase', () => {
    const state = stepOwl(owl('sleeping', 0, 100), 130, 'hard');
    expect(state.phase).toBe('warning');
    expect(state.elapsed).toBe(30);
  });

  it('only catches runners who move while the eyes are open', () => {
    expect(isCaught(owl('sleeping', 500), true)).toBe(false);
    expect(isCaught(owl('warning', 500), true)).toBe(false);
    expect(isCaught(owl('watching', GRACE_MS + 10), true)).toBe(true);
    expect(isCaught(owl('watching', GRACE_MS + 10), false)).toBe(false);
  });

  it('forgives movement in the first moments after the eyes open', () => {
    expect(isCaught(owl('watching', GRACE_MS - 10), true)).toBe(false);
  });

  it('gives harder levels a shorter warning', () => {
    expect(WARNING_MS.hard).toBeLessThan(WARNING_MS.medium);
    expect(WARNING_MS.medium).toBeLessThan(WARNING_MS.easy);
  });
});
