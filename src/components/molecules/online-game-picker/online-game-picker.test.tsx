// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import OnlineGamePicker from './online-game-picker';
import { ONLINE_GAME_PICKER_STUB } from './online-game-picker.stubs';

describe('OnlineGamePicker', () => {
  it('marks the chosen game', () => {
    render(<OnlineGamePicker {...ONLINE_GAME_PICKER_STUB} />);

    expect(screen.getByRole('radio', { name: /Tic-Tac-Toe/ })).toBeChecked();
  });

  it('tells the host about a new choice', () => {
    const onChange = vi.fn();
    render(<OnlineGamePicker {...ONLINE_GAME_PICKER_STUB} onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: /Flappy Bird/ }));

    expect(onChange).toHaveBeenCalledWith('flappy-bird');
  });

  it('does not allow a game the room does not fit', () => {
    render(<OnlineGamePicker {...ONLINE_GAME_PICKER_STUB} />);

    expect(screen.getByRole('radio', { name: /Four in a Row/ })).toBeDisabled();
  });

  it('lets a guest see the choice but not change it', () => {
    render(<OnlineGamePicker {...ONLINE_GAME_PICKER_STUB} isReadOnly />);

    expect(screen.getByRole('radio', { name: /Flappy Bird/ })).toBeDisabled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<OnlineGamePicker {...ONLINE_GAME_PICKER_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
