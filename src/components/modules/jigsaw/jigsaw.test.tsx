// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Jigsaw from './jigsaw';

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Jigsaw {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const pieces = () => screen.getAllByRole('button', { name: /^Piece for/ });

describe('Jigsaw', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <Jigsaw {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with nine loose pieces, nought percent complete, and the clock running', () => {
    renderGame();

    expect(pieces()).toHaveLength(9);
    expect(screen.getByText('0 of 9 placed')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(65_000);
    });
    expect(screen.getByText('1:05')).toBeInTheDocument();
  });

  it('places a piece with a hint, which counts towards the completion', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Place a piece' }));

    expect(screen.getByText('1 of 9 placed')).toBeInTheDocument();
    expect(screen.getByText('11%')).toBeInTheDocument();
    expect(pieces().filter((piece) => (piece as HTMLButtonElement).disabled)).toHaveLength(1);
  });

  it('lets a keyboard player nudge a loose piece', () => {
    renderGame();
    const piece = pieces()[0] as HTMLElement;
    const before = piece.style.left;
    fireEvent.keyDown(piece, { key: 'ArrowRight' });

    expect(pieces()[0]?.style.left).not.toBe(before);
  });

  it('finishes, and reports the result, once every piece is placed', () => {
    const onFinish = renderGame();
    for (let hint = 0; hint < 9; hint++)
      fireEvent.click(screen.getByRole('button', { name: 'Place a piece' }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText('The picture is complete!')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'win' });
    expect(onFinish.mock.calls[0]?.[0].summary).toMatch(/9 hints/);
  });

  it('starts again with a new picture and a fresh clock', () => {
    renderGame();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'New picture' }));

    expect(screen.getByText('0:00')).toBeInTheDocument();
    expect(screen.getByText('0 of 9 placed')).toBeInTheDocument();
  });
});
