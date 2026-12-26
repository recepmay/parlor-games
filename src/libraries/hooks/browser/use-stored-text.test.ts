// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { writeStoredText } from '@/libraries/utilities/browser/stored-text';

import { useStoredChanges, useStoredText } from './use-stored-text';

describe('what is kept on the device', () => {
  it('is followed by key', () => {
    const { result } = renderHook(() => useStoredText('bentolino:test'));
    expect(result.current).toBe('');
    act(() => writeStoredText('bentolino:test', 'yes'));
    expect(result.current).toBe('yes');
  });

  it('is followed as a whole', () => {
    const { result } = renderHook(() => useStoredChanges());
    const before = result.current;
    act(() => writeStoredText('bentolino:anything', '1'));
    expect(result.current).toBeGreaterThan(before);
  });
});
