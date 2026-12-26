// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import CollectionTemplate from './collection-template';

describe('CollectionTemplate', () => {
  it('shows the games of its kind, without accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <CollectionTemplate slug="word-games" />
      </I18nProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Word games' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hangman/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Sudoku/ })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
