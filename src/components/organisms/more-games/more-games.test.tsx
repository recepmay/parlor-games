// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import MoreGames from './more-games';

describe('MoreGames', () => {
  it('links to four other games, without accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <MoreGames slug="kings" />
      </I18nProvider>
    );

    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.queryByRole('link', { name: /^Brain\s*Kings/ })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
