// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import RosterSettings from './roster-settings';
import { ROSTER_SETTINGS_STUB } from './roster-settings.stubs';

describe('RosterSettings', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<RosterSettings {...ROSTER_SETTINGS_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('has one name field per player, with the default name as its hint', () => {
    render(<RosterSettings {...ROSTER_SETTINGS_STUB} count={4} />);

    expect(screen.getAllByRole('textbox')).toHaveLength(4);
    expect(screen.getByRole('textbox', { name: 'Name of player 2' })).toHaveAttribute(
      'placeholder',
      'Player 2'
    );
  });

  it('shows the typed names and reports changes by seat', () => {
    const onNameChange = vi.fn();
    render(
      <RosterSettings {...ROSTER_SETTINGS_STUB} names={['Ada']} onNameChange={onNameChange} />
    );

    expect(screen.getByRole('textbox', { name: 'Name of player 1' })).toHaveValue('Ada');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of player 3' }), {
      target: { value: 'Cem' },
    });
    expect(onNameChange).toHaveBeenCalledWith(2, 'Cem');
  });

  it('lets a party choose how many play, but not two players', () => {
    const onCountChange = vi.fn();

    const { rerender } = render(
      <RosterSettings {...ROSTER_SETTINGS_STUB} onCountChange={onCountChange} />
    );

    fireEvent.click(screen.getByRole('radio', { name: '5' }));
    expect(onCountChange).toHaveBeenCalledWith(5);

    rerender(<RosterSettings {...ROSTER_SETTINGS_STUB} count={2} isCountEditable={false} />);
    expect(screen.queryByRole('radiogroup', { name: 'Players' })).not.toBeInTheDocument();
  });
});
