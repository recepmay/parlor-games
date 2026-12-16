// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import GameTile from './game-tile';
import { GAME_TILE_STUB } from './game-tile.stubs';

describe('GameTile', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<GameTile {...GAME_TILE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('links to the game', () => {
    render(<GameTile {...GAME_TILE_STUB} />);

    expect(screen.getByRole('link')).toHaveAttribute('href', '/games/tic-tac-toe');
  });
});
