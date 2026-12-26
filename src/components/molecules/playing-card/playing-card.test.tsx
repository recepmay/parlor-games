// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import PlayingCard from './playing-card';
import { PLAYING_CARD_STUB } from './playing-card.stubs';

describe('PlayingCard', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<PlayingCard {...PLAYING_CARD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the rank of an open card', () => {
    render(<PlayingCard {...PLAYING_CARD_STUB} />);

    expect(screen.getByRole('img', { name: 'Queen of hearts' })).toHaveTextContent('Q');
  });

  it('gives nothing away about a card that is face down', () => {
    render(<PlayingCard label="Face-down card" />);

    expect(screen.getByRole('img', { name: 'Face-down card' })).toBeEmptyDOMElement();
  });
});
