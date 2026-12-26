// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { switchMotion, wantsLessMotion } from './motion';

describe('motion', () => {
  beforeEach(() => window.localStorage.clear());

  it('marks the page while motion is switched off here', () => {
    expect(wantsLessMotion()).toBe(false);
    switchMotion(true);
    expect(wantsLessMotion()).toBe(true);
    expect(document.documentElement.dataset.motion).toBe('less');
    switchMotion(false);
    expect(wantsLessMotion()).toBe(false);
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });
});
