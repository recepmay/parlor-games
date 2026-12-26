// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useShareText } from './use-share-text';

const setDevice = (isPhone: boolean, tools: object) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: isPhone });
  vi.stubGlobal('navigator', tools);
};

afterEach(() => vi.unstubAllGlobals());

describe('sharing a text', () => {
  it('opens the share sheet of a phone', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setDevice(true, { share });
    const { result } = renderHook(() => useShareText());
    await act(() => result.current.share('Hello', 'https://example.com'));
    expect(share).toHaveBeenCalledWith({ text: 'Hello', url: 'https://example.com' });
    expect(result.current.isCopied).toBe(false);
  });

  it('copies on a computer, with the link on its own line below a longer text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setDevice(false, { clipboard: { writeText }, share: vi.fn() });
    const { result } = renderHook(() => useShareText());
    await act(() => result.current.share('Hello', 'https://example.com'));
    await act(() => result.current.share('One\nTwo', 'https://example.com'));

    expect(writeText.mock.calls).toEqual([
      ['Hello https://example.com'],
      ['One\nTwo\nhttps://example.com'],
    ]);

    expect(result.current.isCopied).toBe(true);
  });

  it('stays quiet when the person changes their mind', async () => {
    setDevice(true, { share: vi.fn().mockRejectedValue(new Error('AbortError')) });
    const { result } = renderHook(() => useShareText());
    await act(() => result.current.share('Hello', 'https://example.com'));
    expect(result.current.isCopied).toBe(false);
  });
});
