// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { readRecord, useRecord } from './use-record';

const SLUG = 'tic-tac-toe';
const STORAGE_KEY = `bentolino:record:${SLUG}`;

describe('useRecord', () => {
  beforeEach(() => window.localStorage.clear());

  it('counts each outcome and keeps it on the device', () => {
    const { result } = renderHook(() => useRecord(SLUG));

    act(() => result.current.add('win'));
    act(() => result.current.add('win'));
    act(() => result.current.add('draw'));

    expect(result.current.record).toEqual({ draw: 1, lose: 0, win: 2 });
    expect(readRecord(SLUG)).toEqual({ draw: 1, lose: 0, win: 2 });
  });

  it('updates every place that shows the record', () => {
    const { result: panel } = renderHook(() => useRecord(SLUG));
    const { result: tile } = renderHook(() => useRecord(SLUG));

    act(() => panel.current.add('lose'));

    expect(tile.current.record.lose).toBe(1);
  });

  it('starts at zero when the storage holds something else', () => {
    window.localStorage.setItem(STORAGE_KEY, 'not a record');
    expect(readRecord(SLUG)).toEqual({ draw: 0, lose: 0, win: 0 });

    window.localStorage.setItem(STORAGE_KEY, '{"win":"many"}');
    expect(readRecord(SLUG)).toEqual({ draw: 0, lose: 0, win: 0 });
  });
});
