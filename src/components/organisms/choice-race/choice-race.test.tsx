// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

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
});
