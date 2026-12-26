// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import TypingRace from './typing-race';

afterEach(() => vi.restoreAllMocks());

const sentence = () => document.querySelector('p .visuallyHidden')?.textContent ?? '';
const field = () => screen.queryByRole('textbox', { name: 'Type the sentence here' });
const type = (value: string) => fireEvent.change(field() as HTMLElement, { target: { value } });

describe('a match of Typing Race', () => {
  it('is won by typing every sentence at once', () => {
    const onFinish = sitAt(TypingRace);

    const result = playOn(onFinish, () => {
      if (pressIfShown(/^(start|next|see)/i)) return;
      if (field() && !field()?.hasAttribute('disabled')) type(sentence());
    });

    expect(result.outcome).toBe('win');
  });

  it('points out a mistake', () => {
    sitAt(TypingRace);
    press('Start');
    wait(200);
    type('#');
    expect(screen.getByText('Mistake. Fix it to keep going.')).toBeInTheDocument();
  });

  it('is lost by not typing at all', () => {
    const onFinish = sitAt(TypingRace, { difficulty: 'hard' });
    expect(
      playOn(onFinish, () => pressIfShown(/^(start|next|see)/i), { pace: 5_000 }).outcome
    ).toBe('lose');
  });
});
