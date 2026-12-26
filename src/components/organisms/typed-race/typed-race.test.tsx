// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { playOn, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import TypedRace from './typed-race';
import { TYPED_RACE_STUB } from './typed-race.stubs';

describe('TypedRace', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TypedRace {...TYPED_RACE_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('asks for a typed answer', () => {
    render(
      <I18nProvider>
        <TypedRace {...TYPED_RACE_STUB} />
      </I18nProvider>
    );

    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  const answerWith = (text: string) => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
    pressIfShown('Answer');
  };

  it('is won by typing every answer first', () => {
    const onFinish = sitAt(TypedRace, TYPED_RACE_STUB as object);

    const result = playOn(onFinish, (turn) => {
      if (pressIfShown(/^(next|see)/i)) return;
      answerWith(TYPED_RACE_STUB.items[turn]?.answer ?? TYPED_RACE_STUB.items.at(-1)?.answer ?? '');
    });

    expect(result.outcome).toBe('win');
  });

  it('lets somebody try again after a wrong answer, and shows letters as time goes by', () => {
    sitAt(TypedRace, TYPED_RACE_STUB as object);
    const slots = screen.getByRole('img', { name: /^Answer with/ });
    const before = slots.textContent;
    answerWith('qqq');
    expect(screen.getByText(/^Not that one\. Wrong guesses: 1/)).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('');
    wait(6_000);
    expect(slots.textContent).not.toBe(before);
  });
});
