import { describe, expect, it } from 'vitest';

import { initialRaceState, raceReducer, type RaceState } from './race';

const you = (correct: boolean, lockout = true) => ({ correct, lockout, type: 'you' as const });
const cpu = (correct: boolean) => ({ correct, type: 'cpu' as const });

describe('race rules', () => {
  it('awards the round to the first correct answer', () => {
    const state = raceReducer(initialRaceState, you(true));
    expect(state.winner).toBe('you');
    expect(state.scores).toEqual({ cpu: 0, you: 1 });
  });

  it('ignores answers after the round is resolved', () => {
    const resolved = raceReducer(initialRaceState, cpu(true));
    const after = raceReducer(resolved, you(true));
    expect(after.scores).toEqual({ cpu: 1, you: 0 });
  });

  it('locks a side out after a wrong answer, and the other side can still win', () => {
    let state = raceReducer(initialRaceState, you(false));
    expect(state.youLocked).toBe(true);
    expect(state.status).toBe('playing');
    state = raceReducer(state, you(true)); // locked: ignored
    expect(state.status).toBe('playing');
    state = raceReducer(state, cpu(true));
    expect(state.winner).toBe('cpu');
  });

  it('scores nobody when both sides are locked out', () => {
    let state = raceReducer(initialRaceState, cpu(false));
    state = raceReducer(state, you(false));
    expect(state.status).toBe('resolved');
    expect(state.winner).toBe('none');
    expect(state.scores).toEqual({ cpu: 0, you: 0 });
  });

  it('lets a side retry when lockout is off (typed answers)', () => {
    let state = raceReducer(initialRaceState, you(false, false));
    expect(state.youLocked).toBe(false);
    state = raceReducer(state, you(true, false));
    expect(state.winner).toBe('you');
  });

  it('times out to no winner, then advances and finishes after the last round', () => {
    let state: RaceState = raceReducer(initialRaceState, { type: 'timeout' });
    expect(state.winner).toBe('none');
    state = raceReducer(state, { rounds: 2, type: 'next' });
    expect(state.round).toBe(1);
    expect(state.status).toBe('playing');
    state = raceReducer(raceReducer(state, { type: 'timeout' }), { rounds: 2, type: 'next' });
    expect(state.status).toBe('finished');
  });
});
