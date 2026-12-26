// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider, useLocalized } from './i18n-context';

const GREETINGS = { en: { hello: 'Hello' } };

function Greeting() {
  return <p>{useLocalized(GREETINGS).hello}</p>;
}

describe('useLocalized', () => {
  it('gives the version for the active language', () => {
    render(
      <I18nProvider>
        <Greeting />
      </I18nProvider>
    );

    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
