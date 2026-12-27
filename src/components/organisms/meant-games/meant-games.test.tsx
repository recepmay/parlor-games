// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import MeantGames from './meant-games';
import { MEANT_GAMES_STUB } from './meant-games.stubs';

afterEach(() => window.history.replaceState(null, '', '/'));

describe('MeantGames', () => {
  it.each(MEANT_GAMES_STUB)('suggests $title for $address', async ({ address, title }) => {
    window.history.replaceState(null, '', address);
    const { container } = render(<MeantGames />, { wrapper: I18nProvider });
    expect(screen.getAllByRole('link')[0]).toHaveTextContent(title);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows nothing for an address like no game', () => {
    window.history.replaceState(null, '', '/wp-login.php');
    const { container } = render(<MeantGames />, { wrapper: I18nProvider });
    expect(container).toBeEmptyDOMElement();
  });
});
