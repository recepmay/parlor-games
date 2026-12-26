// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';
import content from '@/locales/en/content/ballpark.json';

import Ballpark from './ballpark';

afterEach(() => vi.restoreAllMocks());

const answerNow = () =>
  content.questions.find(({ prompt }) => document.body.textContent?.includes(prompt))?.answer ?? 0;

function guess(value: string) {
  const field = screen.queryByRole('textbox', { name: 'Your estimate' });
  if (field && !field.hasAttribute('disabled')) fireEvent.change(field, { target: { value } });
  pressIfShown('Lock in guess');
}

describe('a match of Ballpark', () => {
  it('is won with the exact answers', () => {
    const onFinish = sitAt(Ballpark);

    const result = playOn(
      onFinish,
      () => pressIfShown(/^(next|see)/i) || guess(String(answerNow())),
      { pace: 2_500 }
    );

    expect(result.outcome).toBe('win');
  });

  it('is lost with wild guesses', () => {
    const onFinish = sitAt(Ballpark, { difficulty: 'hard' });

    const result = playOn(onFinish, () => pressIfShown(/^(next|see)/i) || guess('1'), {
      pace: 2_500,
    });

    expect(result.outcome).toBe('lose');
  });

  it('asks for a number', () => {
    sitAt(Ballpark);
    guess('many');
    expect(screen.getByText('Enter a number, like 1500.')).toBeInTheDocument();
  });
});
