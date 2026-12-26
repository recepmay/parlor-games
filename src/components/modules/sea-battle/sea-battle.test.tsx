// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online/online-match.stubs';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import SeaBattle from './sea-battle';
import { FLEET, type PlacedShip } from './sea-battle.logic';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <SeaBattle {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return { onFinish, view };
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** Places the whole fleet with the random button, so that the player can confirm. */
function placeRandomly() {
  press('Randomise');
  press('Ready');
}

describe('SeaBattle', () => {
  it('has no accessibility violations on the hand-over, placing and battle screens', async () => {
    vi.useRealTimers();
    const { view } = renderGame();
    expect(await axe(view.container)).toHaveNoViolations();

    press('I am Player 1');
    expect(await axe(view.container)).toHaveNoViolations();

    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');
    expect(await axe(view.container)).toHaveNoViolations();
  });

  it('starts on a hand-over screen with no board on it', () => {
    renderGame();

    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 1' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);
  });

  it('places ships by choosing a ship and pressing a cell, and takes one back when it is pressed again', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1: Tanker');
    expect(cell(1, 5)).toHaveAccessibleName('Row 1, column 5: Tanker');
    expect(cell(1, 6)).toHaveAccessibleName('Row 1, column 6: water');

    fireEvent.click(cell(1, 3));
    expect(cell(1, 5)).toHaveAccessibleName('Row 1, column 5: water');
  });

  it('refuses a ship that runs off the board or overlaps another, with a message', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.click(cell(1, 8));
    expect(screen.getByText('That ship does not fit on the board there.')).toBeInTheDocument();

    fireEvent.click(cell(2, 1));
    fireEvent.keyDown(window, { key: 'r' });
    press('Freighter (4)');
    fireEvent.click(cell(1, 3));
    expect(screen.getByText('Ships cannot overlap.')).toBeInTheDocument();
  });

  it('rotates a ship with the R key and the button', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.click(cell(1, 1));

    expect(cell(5, 1)).toHaveAccessibleName('Row 5, column 1: Tanker');
    expect(screen.getByRole('button', { name: 'Vertical' })).toBeInTheDocument();
  });

  it('only lets a complete fleet be confirmed', () => {
    renderGame();
    press('I am Player 1');

    expect(screen.getByRole('button', { name: 'Ready' })).toBeDisabled();
    press('Randomise');
    expect(screen.getByRole('button', { name: 'Ready' })).toBeEnabled();
  });

  it('hides each fleet behind a hand-over screen, and shows only shots on the enemy waters', () => {
    renderGame();
    press('I am Player 1');
    fireEvent.click(cell(1, 1));
    press('Randomise');
    press('Ready');

    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 2' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);

    press('I am Player 2');
    expect(screen.getByRole('heading', { name: 'Player 2: place your fleet' })).toBeInTheDocument();

    for (const button of screen.getAllByRole('button', { name: /^Row / })) {
      expect(button.getAttribute('aria-label')).toMatch(/water$/);
    }
  });

  it('plays a turn: fire, see the result, pass the device, and the next player fires', () => {
    renderGame();
    press('I am Player 1');
    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');

    expect(screen.getByText('Player 1: choose a cell to fire at.')).toBeInTheDocument();
    fireEvent.click(cell(1, 1));
    expect(screen.getByText(/^Player 1 fired at row 1, column 1: (miss|hit)/)).toBeInTheDocument();

    fireEvent.click(cell(2, 2));
    expect(cell(2, 2)).toHaveAccessibleName('Row 2, column 2: not fired at');

    press('End turn and pass the device');
    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 2' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);
    press('I am Player 2');
    expect(screen.getByText('Player 2: choose a cell to fire at.')).toBeInTheDocument();
    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1: not fired at');
  });

  it('plays a whole game to the end and reports the winner once', () => {
    const { onFinish } = renderGame();
    press('I am Player 1');
    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');

    // Both players sweep the sea cell by cell, taking turns, until one of the fleets is gone.
    for (let turnNumber = 0; turnNumber < 200; turnNumber++) {
      const index = Math.floor(turnNumber / 2);
      const row = Math.floor(index / 10) + 1;
      const column = (index % 10) + 1;
      fireEvent.click(cell(row, column));

      if (screen.queryByRole('button', { name: 'End turn and pass the device' })) {
        press('End turn and pass the device');
        press(
          screen.queryByRole('button', { name: 'I am Player 2' })
            ? 'I am Player 2'
            : 'I am Player 1'
        );
      } else {
        break;
      }
    }

    expect(screen.getByText(/wins\.$/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

/** Every ship at the left edge, one under the other: the tanker covers row 1, columns 1 to 5. */
const KNOWN_FLEET: readonly PlacedShip[] = FLEET.map((design, row) => ({
  cells: Array.from({ length: design.length }, (_, column) => row * 10 + column),
  id: design.id,
}));

describe('SeaBattle against the computer', () => {
  const renderAgainstCpu = (onFinish = vi.fn()) => {
    const view = render(
      <I18nProvider>
        <SeaBattle {...GAME_PROPS_STUB} difficulty="hard" mode="cpu" onFinish={onFinish} />
      </I18nProvider>
    );

    return { onFinish, view };
  };

  const letCpuPlay = () =>
    act(() => {
      vi.advanceTimersByTime(700);
    });

  it('never asks to pass the device', () => {
    renderAgainstCpu();
    expect(screen.getByRole('heading', { name: 'Place your fleet' })).toBeInTheDocument();
    placeRandomly();

    expect(screen.getByRole('heading', { name: 'Enemy waters' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pass the device/ })).not.toBeInTheDocument();
  });

  it('answers every shot with one of its own, and waits for its turn', () => {
    renderAgainstCpu();
    placeRandomly();

    fireEvent.click(cell(1, 1));
    fireEvent.click(cell(1, 2));
    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: not fired at');

    letCpuPlay();
    expect(screen.getByText(/^CPU fired at row \d+, column \d+: (miss|hit)/)).toBeInTheDocument();
    fireEvent.click(cell(1, 2));
    expect(cell(1, 2)).not.toHaveAccessibleName('Row 1, column 2: not fired at');
  });

  it('plays to the end and reports the result once', () => {
    const { onFinish } = renderAgainstCpu();
    placeRandomly();

    for (let index = 0; index < 100; index++) {
      const target = screen.queryByRole('button', {
        name: new RegExp(`^Row ${Math.floor(index / 10) + 1}, column ${(index % 10) + 1}:`),
      });

      if (!target) break;
      fireEvent.click(target);
      letCpuPlay();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

describe('SeaBattle in a room', () => {
  const renderOnline = (localSeatId: string, savedNote: unknown = null) => {
    const stub = createOnlineMatchStub(localSeatId, savedNote);
    const onFinish = vi.fn();

    const view = render(
      <I18nProvider>
        <SeaBattle
          {...GAME_PROPS_STUB}
          mode="online"
          onFinish={onFinish}
          online={stub.online}
          players={ONLINE_PLAYERS_STUB}
        />
      </I18nProvider>
    );

    const deliver = (payload: unknown, seatId: string) =>
      act(() => {
        stub.deliver(payload, seatId);
      });

    const sent = () => stub.send.mock.calls.map(([payload]) => payload as unknown);

    return { deliver, onFinish, sent, stub, view };
  };

  it('lets both people place at once, and starts when both are ready', async () => {
    vi.useRealTimers();
    const { deliver, sent, view } = renderOnline('seat-1');
    placeRandomly();

    expect(sent()).toEqual([{ kind: 'ready' }]);
    expect(screen.getByText('Waiting for Bo to place a fleet.')).toBeInTheDocument();
    expect(await axe(view.container)).toHaveNoViolations();

    deliver({ kind: 'ready' }, 'seat-2');
    expect(screen.getByRole('heading', { name: 'Enemy waters' })).toBeInTheDocument();
  });

  it('fires by asking the other device, and shows its answer', () => {
    const { deliver, sent } = renderOnline('seat-1');
    placeRandomly();
    deliver({ kind: 'ready' }, 'seat-2');

    fireEvent.click(cell(3, 4));
    fireEvent.click(cell(3, 5));
    expect(sent()).toEqual([{ kind: 'ready' }, { cell: 23, kind: 'shot' }]);

    deliver({ cell: 23, kind: 'report', outcome: 'hit', ship: null }, 'seat-2');
    expect(cell(3, 4)).toHaveAccessibleName('Row 3, column 4: hit');
    expect(screen.getByText('Ada fired at row 3, column 4: hit!')).toBeInTheDocument();
  });

  it('answers a shot at its own fleet without giving the ship away', () => {
    const { deliver, sent } = renderOnline('seat-2', KNOWN_FLEET);
    press('Ready');
    deliver({ kind: 'ready' }, 'seat-1');

    deliver({ cell: 0, kind: 'shot' }, 'seat-1');

    expect(sent().at(-1)).toEqual({ cell: 0, kind: 'report', outcome: 'hit', ship: null });
    expect(screen.getByText(/^Ada fired at row 1, column 1: hit!/)).toBeInTheDocument();
  });

  it('takes no notice of a shot out of turn', () => {
    const { deliver, sent } = renderOnline('seat-1', KNOWN_FLEET);
    press('Ready');
    deliver({ kind: 'ready' }, 'seat-2');

    deliver({ cell: 0, kind: 'shot' }, 'seat-2');

    expect(sent()).toEqual([{ kind: 'ready' }]);
  });

  it('picks the battle up again when its messages are played back after a refresh', () => {
    const { deliver } = renderOnline('seat-1', KNOWN_FLEET);

    deliver({ kind: 'ready' }, 'seat-1');
    deliver({ kind: 'ready' }, 'seat-2');
    deliver({ cell: 23, kind: 'shot' }, 'seat-1');
    deliver({ cell: 23, kind: 'report', outcome: 'miss', ship: null }, 'seat-2');
    deliver({ cell: 0, kind: 'shot' }, 'seat-2');
    deliver({ cell: 0, kind: 'report', outcome: 'hit', ship: null }, 'seat-1');

    expect(cell(3, 4)).toHaveAccessibleName('Row 3, column 4: miss');
    fireEvent.click(cell(5, 5));
    expect(cell(5, 5)).toHaveAccessibleName('Row 5, column 5: not fired at');
    deliver({ cell: 44, kind: 'report', outcome: 'hit', ship: null }, 'seat-2');
    expect(cell(5, 5)).toHaveAccessibleName('Row 5, column 5: hit');
  });

  it('wins when the last ship is reported sunk, and then shows its own fleet', () => {
    const { deliver, onFinish, sent } = renderOnline('seat-1', KNOWN_FLEET);
    press('Ready');
    deliver({ kind: 'ready' }, 'seat-2');

    let answersToGive = 0;

    for (const ship of KNOWN_FLEET) {
      ship.cells.forEach((target, position) => {
        const isLast = position === ship.cells.length - 1;
        fireEvent.click(cell(Math.floor(target / 10) + 1, (target % 10) + 1));
        deliver(
          {
            cell: target,
            kind: 'report',
            outcome: isLast ? 'sunk' : 'hit',
            ship: isLast ? ship : null,
          },
          'seat-2'
        );
        // The other person always misses, along the bottom rows.
        deliver({ cell: 99 - answersToGive, kind: 'shot' }, 'seat-2');
        answersToGive += 1;
      });
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(sent().at(-1)).toEqual({ fleet: KNOWN_FLEET, kind: 'fleet' });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
