// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTabAlert } from './use-tab-alert';

beforeEach(() => {
  document.title = 'Bentolino';
});

afterEach(() => vi.restoreAllMocks());

const setHidden = (isHidden: boolean) =>
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(isHidden);

describe('useTabAlert', () => {
  it('shows the message in the title of a hidden tab until the person is back', () => {
    setHidden(true);
    renderHook(() => useTabAlert('Bo joined'));
    expect(document.title).toBe('Bo joined');

    setHidden(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(document.title).toBe('Bentolino');
  });

  it('leaves the title alone while the person is looking', () => {
    setHidden(false);
    renderHook(() => useTabAlert('Bo joined'));

    expect(document.title).toBe('Bentolino');
  });

  it('brings back the title of the page after two messages, not the first message', () => {
    setHidden(true);
    renderHook(() => useTabAlert('Bo joined'));
    renderHook(() => useTabAlert('Your move'));
    expect(document.title).toBe('Your move');

    setHidden(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(document.title).toBe('Bentolino');
  });
});
