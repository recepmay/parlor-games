// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Tangram from './tangram';

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Tangram {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const loosePieces = () => screen.getAllByRole('button', { name: /loose$/ });

describe('Tangram', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <Tangram {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with seven loose pieces, named by kind, and the clock running', () => {
    renderGame();

    expect(loosePieces()).toHaveLength(7);
    expect(screen.getAllByRole('button', { name: /^Large triangle/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /^Parallelogram/ })).toBeInTheDocument();
    expect(screen.getByText('Shape 1 of 3')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(screen.getByText('1:01')).toBeInTheDocument();
  });

  it('turns the selected piece with the buttons, and not before one is selected', () => {
    renderGame();
    expect(screen.getByRole('button', { name: 'Turn right' })).toBeDisabled();

    const piece = loosePieces()[0] as HTMLElement;
    fireEvent.focus(piece);
    const before = loosePieces()[0]?.getAttribute('aria-label');
    fireEvent.click(screen.getByRole('button', { name: 'Turn right' }));

    expect(loosePieces()[0]?.getAttribute('aria-label')).not.toBe(before);
  });

  it('only lets the parallelogram be flipped', () => {
    renderGame();
    fireEvent.focus(screen.getAllByRole('button', { name: /^Large triangle/ })[0] as HTMLElement);
    expect(screen.getByRole('button', { name: 'Flip over' })).toBeDisabled();

    fireEvent.focus(screen.getByRole('button', { name: /^Parallelogram/ }));
    expect(screen.getByRole('button', { name: 'Flip over' })).toBeEnabled();
  });

  it('moves a piece with the arrow keys', () => {
    renderGame();
    const piece = loosePieces()[0] as HTMLElement;
    const before = piece.getAttribute('points');
    fireEvent.keyDown(piece, { key: 'ArrowRight' });

    expect(loosePieces()[0]?.getAttribute('points')).not.toBe(before);
  });

  it('places a piece with a hint, and counts it', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Place a piece' }));

    expect(screen.getByText('1/7')).toBeInTheDocument();
    expect(loosePieces()).toHaveLength(6);
  });

  it('goes through three shapes and then reports a win', () => {
    const onFinish = renderGame();

    for (let target = 1; target <= 3; target++) {
      for (let hint = 0; hint < 7; hint++)
        fireEvent.click(screen.getByRole('button', { name: 'Place a piece' }));
      if (target < 3) fireEvent.click(screen.getByRole('button', { name: 'Next shape' }));
    }

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText('All three shapes are done!')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].summary).toMatch(/21 hints/);
  });
});
