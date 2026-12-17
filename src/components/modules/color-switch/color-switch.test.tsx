// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import ColorSwitch from './color-switch';
import { advance, jump } from './color-switch.logic';

vi.mock('./color-switch.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./color-switch.logic')>();
  return { ...original, advance: vi.fn(original.advance), jump: vi.fn(original.jump) };
});

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});
beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
  vi.mocked(jump).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <ColorSwitch {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  return onFinish;
};

describe('ColorSwitch', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <ColorSwitch {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the goal and waits for the start button', () => {
    render(
      <I18nProvider>
        <ColorSwitch {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Press Start. Pass 5 obstacles to win.')).toBeInTheDocument();
  });

  it('jumps on the key, the field and the button, and not once paused', () => {
    vi.mocked(jump).mockImplementation((play) => play);
    renderGame();

    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.pointerDown(
      screen
        .getByRole('group', { name: 'Color Switch play area' })
        .querySelector('canvas') as HTMLCanvasElement
    );
    fireEvent.click(screen.getByRole('button', { name: 'Jump' }));
    expect(jump).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(jump).toHaveBeenCalledTimes(3);
  });

  it('shows the score as obstacles are passed and wins at the goal', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['passed'],
      play: { ...play, score: 3 },
    }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText('Score').nextSibling?.textContent).toBe('3');

    vi.mocked(advance).mockImplementation((play) => ({
      events: ['passed', 'crashed'],
      play: { ...play, score: 5, status: 'lost' },
    }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('parlor:best:color-switch:easy')).toBe('5');
  });

  it('loses when the ball crashes or falls, and says which', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['fell'],
      play: { ...play, status: 'lost' },
    }));

    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Fell off the bottom at 0.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
