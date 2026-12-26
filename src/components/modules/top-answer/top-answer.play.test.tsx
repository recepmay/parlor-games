// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';
import content from '@/locales/en/content/top-answer.json';

import TopAnswer from './top-answer';

afterEach(() => vi.restoreAllMocks());

const answer = (text: string) => {
  const field = screen.queryByRole('textbox', { name: 'Your answer' });
  if (!field || field.hasAttribute('disabled')) return;
  fireEvent.change(field, { target: { value: text } });
  press('Lock it in');
};

describe('a match of Top Answer', () => {
  it('is won with the answer at the top of every list', () => {
    const onFinish = sitAt(TopAnswer);

    const result = playOn(
      onFinish,
      () => {
        if (pressIfShown(/^(next|see)/i)) return;

        const question = content.questions.find(({ prompt }) =>
          document.body.textContent?.includes(prompt)
        );

        answer(question?.answers[0]?.text ?? '');
      },
      { pace: 2_000 }
    );

    expect(result.outcome).toBe('win');
  });

  it('gives nothing for an answer that is not on the list', () => {
    sitAt(TopAnswer);
    answer('qwertyuiop');
    wait(500);
    expect(screen.getByText(/is not on the list\. No points\./)).toBeInTheDocument();
  });
});
