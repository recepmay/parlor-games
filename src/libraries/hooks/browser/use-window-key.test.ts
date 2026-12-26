// @vitest-environment jsdom
import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useWindowKey } from './use-window-key';

describe('useWindowKey', () => {
  afterEach(() => document.body.replaceChildren());

  it('hears a key anywhere on the page, but not while somebody types', () => {
    const onKey = vi.fn();
    const input = document.createElement('input');
    document.body.append(input);
    renderHook(() => useWindowKey('keydown', onKey));

    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(input, { key: 'b' });

    expect(onKey).toHaveBeenCalledOnce();
  });

  it('can listen to text fields as well, and can be switched off', () => {
    const onKey = vi.fn();
    const input = document.createElement('input');
    document.body.append(input);

    const { rerender } = renderHook(
      ({ enabled }) => useWindowKey('keydown', onKey, { allowInInputs: true, enabled }),
      { initialProps: { enabled: true } }
    );

    fireEvent.keyDown(input, { key: 'a' });
    rerender({ enabled: false });
    fireEvent.keyDown(input, { key: 'b' });

    expect(onKey).toHaveBeenCalledOnce();
  });
});
