// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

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
});
