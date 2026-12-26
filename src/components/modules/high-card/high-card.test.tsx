// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import HighCard from './high-card';

describe('HighCard', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <HighCard {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('plays one round when two cards are pressed before the first one is gone', () => {
    const { container } = render(
      <I18nProvider>
        <HighCard {...GAME_PROPS_STUB} difficulty="hard" />
      </I18nProvider>
    );

    const cards = () =>
      screen.getAllByRole('button', { name: /of (clubs|diamonds|hearts|spades)/i });

    const [first, second] = cards();

    act(() => {
      first?.click();
      second?.click();
    });

    expect(container.textContent).toContain('1 of 7');
    expect(cards()).toHaveLength(6);
  });
});
