// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import GapGlider from './gap-glider';

afterEach(() => vi.restoreAllMocks());

describe('a run of Gap Glider', () => {
  it.each([420, 560])('flies with a lift every %i milliseconds until it crashes', (pace) => {
    const onFinish = sitAt(GapGlider, { difficulty: 'veryEasy' });
    press('Start');
    const result = playOn(onFinish, () => fireEvent.keyDown(window, { key: ' ' }), { pace });
    expect(result.summary).toMatch(/^\d+ pillars?\. Best: \d+\.$/);
  });
});
