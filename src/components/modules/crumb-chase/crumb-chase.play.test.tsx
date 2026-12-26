// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import CrumbChase from './crumb-chase';

afterEach(() => vi.restoreAllMocks());

const KEYS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

describe('a run of Crumb Chase', () => {
  it('is steered with the keys until the cats have won', () => {
    const onFinish = sitAt(CrumbChase, { difficulty: 'veryHard' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => fireEvent.keyDown(window, { key: KEYS[turn % KEYS.length] }),
      { pace: 400 }
    );

    expect(result.summary).toMatch(/^Caught in garden 1 with \d+ points?\. Best: \d+\.$/);
  });

  it('stands still while it is paused', () => {
    sitAt(CrumbChase);
    press('Start');
    wait(600);
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getAllByRole('button', { name: 'Resume' }).length).toBeGreaterThan(0);
    const before = document.body.textContent;
    wait(3_000);
    expect(document.body.textContent).toBe(before);
  });
});
