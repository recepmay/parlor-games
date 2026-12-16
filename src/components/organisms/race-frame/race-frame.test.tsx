// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RaceFrame from './race-frame';
import { RACE_FRAME_STUB } from './race-frame.stubs';

describe('RaceFrame', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <RaceFrame {...RACE_FRAME_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the question it frames', () => {
    render(
      <I18nProvider>
        <RaceFrame {...RACE_FRAME_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Question')).toBeInTheDocument();
  });
});
