// @vitest-environment jsdom
import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAutoPause } from './use-auto-pause';

describe('useAutoPause', () => {
  afterEach(() => void vi.restoreAllMocks());

  it('pauses when the window loses the focus or the tab is hidden', () => {
    const onPause = vi.fn();
    renderHook(() => useAutoPause(true, onPause));

    fireEvent.blur(window);
    expect(onPause).toHaveBeenCalledTimes(1);

    fireEvent(document, new Event('visibilitychange'));
    expect(onPause).toHaveBeenCalledTimes(1);

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(onPause).toHaveBeenCalledTimes(2);
  });

  it('leaves a game alone that is not being played', () => {
    const onPause = vi.fn();
    renderHook(() => useAutoPause(false, onPause));

    fireEvent.blur(window);

    expect(onPause).not.toHaveBeenCalled();
  });
});
