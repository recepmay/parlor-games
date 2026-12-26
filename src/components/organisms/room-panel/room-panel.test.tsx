// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RoomPanel, { type RoomPanelProps } from './room-panel';
import { ROOM_PANEL_STUB } from './room-panel.stubs';

const setup = (props: Partial<RoomPanelProps> = {}) =>
  render(
    <I18nProvider>
      <RoomPanel {...ROOM_PANEL_STUB} {...props} />
    </I18nProvider>
  );

describe('RoomPanel', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('names everybody who is in the room', () => {
    setup();

    expect(screen.getAllByRole('listitem').map((seat) => seat.textContent)).toEqual([
      expect.stringContaining('Ada'),
      expect.stringContaining('Grace'),
    ]);
  });

  it('has a way out', () => {
    const onLeave = vi.fn();
    setup({ onLeave });

    fireEvent.click(screen.getByRole('button', { name: 'Leave room' }));

    expect(onLeave).toHaveBeenCalledOnce();
  });
});
