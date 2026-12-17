// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';

import GameSettings from './game-settings';
import { GAME_SETTINGS_STUB } from './game-settings.stubs';

describe('GameSettings', () => {
  it('renders in place when the page has no settings column', () => {
    render(
      <section aria-label="game">
        <GameSettings {...GAME_SETTINGS_STUB} />
      </section>
    );

    expect(screen.getByRole('region', { name: 'game' })).toHaveTextContent('Maze size');
  });

  it('moves into the settings column when the page has one', () => {
    const column = document.createElement('div');
    document.body.append(column);

    render(
      <SettingsPanelContext value={column}>
        <section aria-label="game">
          <GameSettings {...GAME_SETTINGS_STUB} />
        </section>
      </SettingsPanelContext>
    );

    expect(column).toHaveTextContent('Maze size');
    expect(screen.getByRole('region', { name: 'game' })).not.toHaveTextContent('Maze size');
    column.remove();
  });
});
