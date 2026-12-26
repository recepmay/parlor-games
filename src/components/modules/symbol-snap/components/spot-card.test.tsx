// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import { createDeck } from '../symbol-snap.deck';
import SpotCard from './spot-card';

const deck = createDeck(5);

const renderCard = (props: Partial<Parameters<typeof SpotCard>[0]> = {}) =>
  render(
    <I18nProvider>
      <SpotCard card={3} deck={deck} label="Test card" seed={4} {...props} />
    </I18nProvider>
  );

describe('SpotCard', () => {
  it('has no accessibility violations, as a card to play and as a card to look at', async () => {
    const playable = renderCard({ onPick: vi.fn() });
    expect(await axe(playable.container)).toHaveNoViolations();
    playable.unmount();

    const still = renderCard();
    expect(await axe(still.container)).toHaveNoViolations();
  });

  it('shows a button for each of the six symbols, each with a name', () => {
    renderCard({ onPick: vi.fn() });
    const buttons = within(screen.getByRole('group', { name: 'Test card' })).getAllByRole('button');

    expect(buttons).toHaveLength(6);
    expect(new Set(buttons.map((button) => button.getAttribute('aria-label'))).size).toBe(6);
  });

  it('reports the number of the symbol that was tapped', () => {
    const onPick = vi.fn();
    renderCard({ onPick });
    fireEvent.click(within(screen.getByRole('group')).getAllByRole('button')[0] as HTMLElement);

    expect(onPick).toHaveBeenCalledTimes(1);
    expect(deck.cards[3]).toContain(onPick.mock.calls[0]?.[0]);
  });

  it('is only shown, and described in words, when nothing can be picked', () => {
    renderCard();

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/^Test card: .+,.+/);
  });

  it('hides the symbols while the game is paused', () => {
    const { container } = renderCard({ hidden: true, onPick: vi.fn() });

    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('is laid out the same way for the same seed, so a card looks the same each time it is drawn', () => {
    const first = renderCard({ onPick: vi.fn() });

    const firstStyles = [...first.container.querySelectorAll('button')].map((button) =>
      button.getAttribute('style')
    );

    first.unmount();
    const second = renderCard({ onPick: vi.fn() });

    const secondStyles = [...second.container.querySelectorAll('button')].map((button) =>
      button.getAttribute('style')
    );

    expect(secondStyles).toEqual(firstStyles);
  });
});
