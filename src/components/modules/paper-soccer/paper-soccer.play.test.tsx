// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import PaperSoccer from './paper-soccer';

afterEach(() => vi.restoreAllMocks());

describe('a match of Paper Soccer', () => {
  it.each(['easy', 'hard'] as const)('is kicked to the end against the CPU on %s', (difficulty) => {
    const onFinish = sitAt(PaperSoccer, { difficulty });
    expect(playOn(onFinish, () => pressIfShown(/^Kick /), { pace: 900 }).summary).toMatch(
      /after \d+ kicks?\.$/
    );
  });

  it('is played with the keys for eight directions', () => {
    sitAt(PaperSoccer, LOCAL_GAME_PROPS_STUB);

    for (const key of ['ArrowUp', 'q', 'e', 'z', 'c', 'ArrowDown', 'ArrowLeft']) {
      fireEvent.keyDown(window, { key });
      wait(200);
    }

    expect(screen.getByLabelText(/^Pitch with [1-9]/)).toBeInTheDocument();
  });
});
