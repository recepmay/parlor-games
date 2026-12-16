// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import GameRules from './game-rules';
import { GAME_RULES_STUB } from './game-rules.stubs';

describe('GameRules', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<GameRules {...GAME_RULES_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists every rule', () => {
    render(<GameRules {...GAME_RULES_STUB} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(GAME_RULES_STUB.rules.length);
  });
});
