// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import HangmanFigure from './hangman-figure';
import { HANGMAN_FIGURE_STUB } from './hangman-figure.stubs';

describe('HangmanFigure', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<HangmanFigure {...HANGMAN_FIGURE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is described by its label', () => {
    render(<HangmanFigure {...HANGMAN_FIGURE_STUB} />);

    expect(screen.getByRole('img', { name: HANGMAN_FIGURE_STUB.label })).toBeTruthy();
  });

  it('draws only the parts it is given', () => {
    const { container } = render(<HangmanFigure {...HANGMAN_FIGURE_STUB} drawn={['head']} />);

    expect(container.querySelectorAll('path[pathlength]')).toHaveLength(0);
  });
});
