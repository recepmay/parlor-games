// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { isSoundOn } from '@/libraries/utilities/browser/sounds';

import GameActions from './game-actions';

const renderActions = () =>
  render(
    <I18nProvider>
      <GameActions slug="nim" />
    </I18nProvider>
  );

beforeEach(() => localStorage.clear());

describe('GameActions', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderActions();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('remembers a favourite', () => {
    const { unmount } = renderActions();
    fireEvent.click(screen.getByRole('button', { name: 'Favourite', pressed: false }));
    unmount();

    renderActions();
    expect(screen.getByRole('button', { name: 'Favourite', pressed: true })).toBeInTheDocument();
  });

  it('switches the sounds of all games', () => {
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: 'Sound' }));

    expect(isSoundOn()).toBe(true);
    expect(screen.getByRole('button', { name: 'Sound', pressed: true })).toBeInTheDocument();
  });
});
