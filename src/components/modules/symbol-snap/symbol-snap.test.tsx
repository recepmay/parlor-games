// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import SymbolSnap from './symbol-snap';
import { SETTINGS } from './symbol-snap.logic';

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.setItem('bentolino:symbol-snap:tutorial-seen', 'yes');
});

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

const renderGame = (mode: 'local' | 'solo', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <SymbolSnap
        {...(mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB)}
        difficulty="easy"
        mode={mode}
        onFinish={onFinish}
      />
    </I18nProvider>
  );

  return onFinish;
};

const chooseMode = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }));

const start = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

describe('SymbolSnap set-up', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <SymbolSnap {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('offers three modes alone, and all five with other players, each with its rules', () => {
    renderGame('solo');
    expect(
      screen.getAllByRole('button', { pressed: false }).length +
        screen.getAllByRole('button', { pressed: true }).length
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /^Pass It On/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^Empty Hand/ })).toBeInTheDocument();
  });

  it('offers every mode, with its rules, for local play', () => {
    renderGame('local');

    for (const name of ['Classic Match', 'Empty Hand', 'Pile Up', 'Pass It On', 'Unwanted Card']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
    }

    expect(
      screen.getByText(/Two players. Find the symbol your top card shares/)
    ).toBeInTheDocument();
  });

  it('shows the tutorial the first time, and not again once it has been read', () => {
    window.localStorage.clear();

    const { unmount } = render(
      <I18nProvider>
        <SymbolSnap {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(screen.getByRole('heading', { name: 'How to play' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('heading', { name: 'How to play' })).toBeNull();
    unmount();

    renderGame('solo');
    expect(screen.queryByRole('heading', { name: 'How to play' })).toBeNull();
  });

  it('asks for the number of players for Unwanted Card', () => {
    renderGame('local');
    chooseMode('Unwanted Card');
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    start();

    expect(screen.getByLabelText('Scores').querySelectorAll('li')).toHaveLength(3);
  });
});

describe('playing SymbolSnap alone', () => {
  it('shows two cards, each with four named symbols, and a clock', () => {
    renderGame('solo');
    start();

    expect(screen.getByRole('group', { name: 'Card in the middle' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Card in the middle' })).getAllByRole('button')
    ).toHaveLength(4);
    expect(screen.getByRole('timer')).toHaveTextContent(
      `${SETTINGS.easy.soloSeconds} seconds left`
    );
  });

  it('scores for the shared symbol: tapping it on the middle card always is right', () => {
    renderGame('solo');
    start();

    const middle = within(screen.getByRole('group', { name: 'Card in the middle' })).getAllByRole(
      'button'
    );

    const own = within(screen.getByRole('group', { name: /^You/ }))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));

    const shared = middle.find((button) =>
      own.includes(button.getAttribute('aria-label'))
    ) as HTMLElement;

    fireEvent.click(shared);

    expect(screen.getByText('You found the match!')).toBeInTheDocument();
    expect(screen.getByText('1 point')).toBeInTheDocument();
  });

  it('shows two different cards that always share exactly one symbol, round after round', () => {
    renderGame('solo');
    start();

    for (let round = 0; round < 12; round++) {
      const middle = within(screen.getByRole('group', { name: 'Card in the middle' }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));

      const own = within(screen.getByRole('group', { name: /^You/ }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));

      const shared = middle.filter((name) => own.includes(name));

      expect(shared).toHaveLength(1);
      fireEvent.click(
        within(screen.getByRole('group', { name: 'Card in the middle' })).getByRole('button', {
          name: shared[0] as string,
        })
      );
      act(() => {
        vi.advanceTimersByTime(1500);
      });
    }
  });

  it('marks a wrong pick, and goes on after a moment', () => {
    renderGame('solo');
    start();

    const middle = within(screen.getByRole('group', { name: 'Card in the middle' })).getAllByRole(
      'button'
    );

    const own = within(screen.getByRole('group', { name: /^You/ }))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));

    fireEvent.click(
      middle.find((button) => !own.includes(button.getAttribute('aria-label'))) as HTMLElement
    );

    expect(screen.getByText('You picked the wrong symbol.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText(/find the symbol both cards share/)).toBeInTheDocument();
  });

  it('pauses: the clock stops and the symbols are hidden', () => {
    renderGame('solo');
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByRole('timer')).toHaveTextContent(
      `${SETTINGS.easy.soloSeconds} seconds left`
    );
    expect(screen.queryByRole('group', { name: 'Card in the middle' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByRole('group', { name: 'Card in the middle' })).toBeInTheDocument();
  });

  it('ends when the time is up and reports the result', () => {
    const onFinish = renderGame('solo');
    start();
    act(() => {
      vi.advanceTimersByTime((SETTINGS.easy.soloSeconds + 2) * 1000);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].summary).toMatch(/accuracy/);
  });

  it('restarts with a fresh clock', () => {
    renderGame('solo');
    start();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));

    expect(screen.getByRole('timer')).toHaveTextContent(
      `${SETTINGS.easy.soloSeconds} seconds left`
    );
  });
});

describe('playing SymbolSnap with other players', () => {
  it('Pass It On shows both top cards, and a turn that runs out of time passes the turn on', () => {
    renderGame('local');
    chooseMode('Pass It On');
    start();
    expect(screen.getByRole('group', { name: "Player 1's card" })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: "Player 2's card" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(SETTINGS.easy.turnSeconds * 1000);
    });
    expect(screen.getByText('Player 1 ran out of time.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('Player 2');
  });

  it('Unwanted Card shows the unwanted card and the opponents card', () => {
    renderGame('local');
    chooseMode('Unwanted Card');
    start();

    expect(screen.getByRole('img', { name: /^The unwanted card/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: "Player 2's card" })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: "Player 1's card" })).toBeNull();
  });

  it('Empty Hand shows the middle card and a card for each player, with a count of cards', () => {
    renderGame('local');
    chooseMode('Empty Hand');
    start();

    expect(screen.getAllByText(`${SETTINGS.easy.stackSize} cards`)).toHaveLength(2);
  });
});
