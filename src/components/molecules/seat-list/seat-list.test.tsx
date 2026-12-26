// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import SeatList from './seat-list';
import { SEAT_LIST_STUB } from './seat-list.stubs';

describe('SeatList', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<SeatList {...SEAT_LIST_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('marks the host, this device and a player who left', () => {
    render(<SeatList {...SEAT_LIST_STUB} />);

    const rows = within(screen.getByRole('list', { name: 'Players in the room' })).getAllByRole(
      'listitem'
    );

    expect(rows.map((row) => row.textContent)).toEqual(['AdaHost', 'BoYou', 'CemLeft']);
  });

  it('marks a player whose connection dropped', () => {
    const [ada] = SEAT_LIST_STUB.seats;
    render(<SeatList {...SEAT_LIST_STUB} seats={ada ? [{ ...ada, isAway: true }] : []} />);

    expect(screen.getByRole('listitem')).toHaveTextContent('Reconnecting');
  });

  it('shows how many seats are still empty', () => {
    render(
      <SeatList {...SEAT_LIST_STUB} emptySeats={{ count: 2, label: 'Waiting for a player' }} />
    );

    expect(screen.getAllByText('Waiting for a player')).toHaveLength(2);
  });
});
