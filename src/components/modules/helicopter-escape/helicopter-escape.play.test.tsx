// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import HelicopterEscape from './helicopter-escape';

afterEach(() => vi.restoreAllMocks());

describe('a run of Helicopter Escape', () => {
  it('crashes without climbing', () => {
    const onFinish = sitAt(HelicopterEscape);
    press('Start');
    expect(playOn(onFinish, () => undefined).outcome).toBe('lose');
  });

  it('stays in the air by climbing now and then', () => {
    const onFinish = sitAt(HelicopterEscape, { difficulty: 'veryEasy' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) =>
        turn % 2 === 0
          ? fireEvent.keyDown(window, { key: ' ' })
          : fireEvent.keyUp(window, { key: ' ' }),
      { pace: 260 }
    );

    expect(result.summary).toMatch(/^\d+ m\. Best: \d+ m\.$/);
  });
});
