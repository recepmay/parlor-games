// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameSettings, { type GameSettingsProps } from './game-settings';
import { GAME_SETTINGS_STUB } from './game-settings.stubs';

const setup = (props: Partial<GameSettingsProps> = {}) =>
  render(
    <I18nProvider>
      <GameSettings {...GAME_SETTINGS_STUB} {...props} />
    </I18nProvider>
  );

describe('GameSettings', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('reports another difficulty and another mode', () => {
    const onDifficultyChange = vi.fn();
    const onModeChange = vi.fn();
    setup({ onDifficultyChange, onModeChange });

    fireEvent.click(screen.getByRole('radio', { name: 'Hard' }));
    fireEvent.click(screen.getByRole('radio', { name: /Two players/ }));

    expect(onDifficultyChange).toHaveBeenCalledExactlyOnceWith('hard');
    expect(onModeChange).toHaveBeenCalledExactlyOnceWith('local');
  });

  it('has no difficulty and no record for two people who play each other', () => {
    setup({ mode: 'local' });

    expect(screen.queryByRole('radio', { name: 'Hard' })).not.toBeInTheDocument();
    expect(screen.queryByText('Won')).not.toBeInTheDocument();
  });

  it('restarts from the button', () => {
    const onRestart = vi.fn();
    setup({ onRestart });

    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));

    expect(onRestart).toHaveBeenCalledOnce();
  });
});
