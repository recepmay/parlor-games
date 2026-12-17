// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import HotPotato from './hot-potato';
import { MINIMUM_FUSE_SECONDS, PASS_COOLDOWN_MILLISECONDS, ROUNDS } from './hot-potato.logic';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <HotPotato {...GAME_PROPS_STUB} mode="local" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};
const run = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
const lightFuse = () => fireEvent.click(screen.getByRole('button', { name: /^Light the fuse/ }));
const burnOut = () => run(MINIMUM_FUSE_SECONDS * 1000 + 500);

describe('HotPotato', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <HotPotato {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the fuse to be lit, with both pass buttons disabled', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Light the fuse for round 1' })).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /: pass/ }))
      expect(button).toBeDisabled();
  });

  it('lets only the holder pass, with a button or a key', () => {
    renderGame();
    lightFuse();
    run(PASS_COOLDOWN_MILLISECONDS + 50);

    const [first, second] = screen.getAllByRole('button', { name: /: pass/ });
    expect(first).toBeEnabled();
    expect(second).toBeDisabled();
    fireEvent.click(first as HTMLElement);
    expect(screen.getAllByText(/Player 2 has the potato/).length).toBeGreaterThan(0);

    run(PASS_COOLDOWN_MILLISECONDS + 50);
    fireEvent.keyDown(window, { key: 'l' });
    expect(screen.getAllByText(/Player 1 has the potato/).length).toBeGreaterThan(0);
  });

  it('ignores the wrong key and a key held down', () => {
    renderGame();
    lightFuse();
    run(PASS_COOLDOWN_MILLISECONDS + 50);

    fireEvent.keyDown(window, { key: 'l' });
    fireEvent.keyDown(window, { key: 'a', repeat: true });
    expect(screen.getAllByText(/Player 1 has the potato/).length).toBeGreaterThan(0);
  });

  it('makes the holder lose when the fuse runs out, and offers the next round', () => {
    renderGame();
    lightFuse();
    burnOut();

    expect(screen.getAllByText(/Player 1 was holding it/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByRole('button', { name: 'Light the fuse for round 2' })).toBeInTheDocument();
  });

  it('reports the winner after the last round', () => {
    const onFinish = renderGame();
    for (let round = 1; round <= ROUNDS; round++) {
      lightFuse();
      burnOut();
      fireEvent.click(
        screen.getByRole('button', { name: round === ROUNDS ? 'See result' : 'Next round' })
      );
    }
    run(1000);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ headline: 'Player 2 wins!', outcome: 'lose' })
    );
  });

  it('stops its animation loop when closed', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const { unmount } = render(
      <I18nProvider>
        <HotPotato {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );
    lightFuse();
    unmount();

    expect(cancel).toHaveBeenCalled();
  });
});
