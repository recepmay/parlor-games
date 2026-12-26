// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import DirectionPad from './direction-pad';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderPad = (onStep = vi.fn(), disabled = false) => {
  const view = render(
    <I18nProvider>
      <DirectionPad disabled={disabled} label="Move" onStep={onStep} />
    </I18nProvider>
  );

  return { onStep, ...view };
};

describe('DirectionPad', () => {
  it('has four named buttons and no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = renderPad();

    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('steps once on press, then repeats while held, and stops on release', () => {
    const { onStep } = renderPad();
    const east = screen.getByRole('button', { name: 'Right' });

    fireEvent.pointerDown(east);
    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onStep).toHaveBeenLastCalledWith('east');

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onStep.mock.calls.length).toBeGreaterThanOrEqual(3);

    fireEvent.pointerUp(east);
    const calls = onStep.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onStep).toHaveBeenCalledTimes(calls);
  });

  it('steps once for a keyboard press', () => {
    const { onStep } = renderPad();

    fireEvent.click(screen.getByRole('button', { name: 'Up' }), { detail: 0 });

    expect(onStep).toHaveBeenCalledWith('north');
  });

  it('stops repeating when it is unmounted', () => {
    const { onStep, unmount } = renderPad();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Left' }));
    unmount();
    const calls = onStep.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(onStep).toHaveBeenCalledTimes(calls);
  });

  it('disables every button', () => {
    renderPad(vi.fn(), true);

    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });
});
