// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import ChoiceRace from './choice-race';
import { CHOICE_RACE_STUB } from './choice-race.stubs';

describe('ChoiceRace', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <ChoiceRace {...CHOICE_RACE_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the question and its options', () => {
    render(
      <I18nProvider>
        <ChoiceRace {...CHOICE_RACE_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Capital of France?')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.getByText('Rome')).toBeInTheDocument();
  });

  it('is won with the right answer', () => {
    const onFinish = sitAt(ChoiceRace, CHOICE_RACE_STUB as object);
    const result = playOn(onFinish, () => pressIfShown(/^(next|see)/i) || pressIfShown('Paris'));
    expect(result.outcome).toBe('win');
  });

  it('lets nobody guess twice in one round', () => {
    const onFinish = sitAt(ChoiceRace, CHOICE_RACE_STUB as object);
    press('Rome');
    expect(screen.getByRole('button', { name: /Paris/ })).toBeDisabled();
    expect(playOn(onFinish, () => pressIfShown(/^(next|see)/i), { pace: 2_000 }).outcome).not.toBe(
      'win'
    );
  });
});
