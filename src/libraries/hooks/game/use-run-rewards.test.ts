// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { type RunRewardsOptions, useRunRewards } from './use-run-rewards';

const setup = (changes: Partial<RunRewardsOptions> = {}) =>
  renderHook(() =>
    useRunRewards({
      hasLevels: true,
      isDaily: false,
      isOnline: false,
      level: 'medium',
      slug: 'tic-tac-toe',
      ...changes,
    })
  );

describe('useRunRewards', () => {
  beforeEach(() => window.localStorage.clear());

  it('gives the stars of the level for a win', () => {
    const { result } = setup();

    act(() => result.current.reward({ outcome: 'win' }));

    expect(result.current.award?.stars).toEqual({ earlier: 0, now: 2 });
  });

  it('counts the losses in a row until a win, and a draw changes nothing', () => {
    const { result } = setup();

    act(() => result.current.reward({ outcome: 'lose' }));
    act(() => result.current.reward({ outcome: 'draw' }));
    act(() => result.current.reward({ outcome: 'lose' }));
    expect(result.current.lossesInARow).toBe(2);
    expect(result.current.award?.stars).toBeNull();

    act(() => result.current.reward({ outcome: 'win' }));
    expect(result.current.lossesInARow).toBe(0);
  });

  it('forgets the losses when another level is chosen', () => {
    const { result } = setup();
    act(() => result.current.reward({ outcome: 'lose' }));

    act(() => result.current.forgetLosses());

    expect(result.current.lossesInARow).toBe(0);
  });

  it('gives points by the level, and none for a loss', () => {
    const { result } = setup({ level: 'hard' });

    act(() => result.current.reward({ outcome: 'lose' }));
    expect(result.current.award?.gained).toBe(0);

    act(() => result.current.reward({ outcome: 'win' }));
    expect(result.current.award?.gained).toBe(30);
  });

  it('gives points but no stars for a win against people', () => {
    const { result } = setup({ isOnline: true, level: 'easy' });

    act(() => result.current.reward({ outcome: 'win' }));

    expect(result.current.award).toMatchObject({ gained: 30, stars: null });
  });

  it('tells about an achievement once', () => {
    const { result } = setup();
    window.localStorage.setItem('bentolino:record:tic-tac-toe', '{"draw":0,"lose":0,"win":1}');

    act(() => result.current.reward({ outcome: 'win' }));
    expect(result.current.award?.achievement).toBe('firstWin');

    act(() => result.current.reward({ outcome: 'win' }));
    expect(result.current.award?.achievement).toBeNull();
  });
});
