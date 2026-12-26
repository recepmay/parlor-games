// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import WordTug from './word-tug';

describe('WordTug', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <WordTug {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('reports the result once, also when React runs everything twice', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(
      <StrictMode>
        <I18nProvider>
          <WordTug {...GAME_PROPS_STUB} difficulty="hard" onFinish={onFinish} />
        </I18nProvider>
      </StrictMode>
    );

    // Nobody types, so the computer pulls every time.
    for (let second = 0; second < 120; second += 1) act(() => vi.advanceTimersByTime(1000));

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({ outcome: 'lose' });
  });
});
