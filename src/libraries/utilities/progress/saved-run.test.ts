// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { forgetSavedRun, readSavedSlugs, savedRunOf } from './saved-run';

describe('savedRunOf', () => {
  const run = savedRunOf({ level: 'hard', mode: 'solo', slug: 'sudoku' });

  beforeEach(() => window.localStorage.clear());

  it('gives back what was kept', () => {
    expect(run.read()).toBe('');
    run.write('position');
    expect(run.read()).toBe('position');
    expect(readSavedSlugs()).toBe('sudoku');
  });

  it('keeps a run of one level away from another level or mode', () => {
    run.write('position');
    expect(savedRunOf({ level: 'easy', mode: 'solo', slug: 'sudoku' }).read()).toBe('');
    expect(savedRunOf({ level: 'hard', mode: 'cpu', slug: 'sudoku' }).read()).toBe('');
    expect(run.read()).toBe('position');
  });

  it('forgets a run', () => {
    run.write('position');
    forgetSavedRun('sudoku');
    expect(run.read()).toBe('');
    expect(readSavedSlugs()).toBe('');
  });

  it('takes no notice of anything else in storage', () => {
    window.localStorage.setItem('bentolino:saved:sudoku', '{"version":0,"position":"old"}');
    window.localStorage.setItem('bentolino:saved:chess', 'x');
    expect(run.read()).toBe('');
    expect(readSavedSlugs()).toBe('sudoku');
    window.localStorage.setItem('bentolino:saved:sudoku', 'nonsense');
    expect(run.read()).toBe('');
  });
});
