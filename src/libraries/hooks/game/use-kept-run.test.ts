// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RunProgress } from '@/types/game';

import { useKeepRun, useRunStart } from './use-kept-run';

const createProgress = (text = ''): RunProgress & { text: string } => ({
  read() {
    return this.text;
  },
  text,
  write(next) {
    this.text = next;
  },
});

const FRESH = { board: [0, 0], seconds: 0 };

describe('useRunStart', () => {
  it('starts fresh without a kept run, and goes on with one', () => {
    expect(renderHook(() => useRunStart(undefined, () => FRESH)).result.current).toBe(FRESH);

    const progress = createProgress('{"board":[1,0],"seconds":12}');
    expect(renderHook(() => useRunStart(progress, () => FRESH)).result.current).toEqual({
      board: [1, 0],
      seconds: 12,
    });
  });

  it.each(['nonsense', '{"board":"x","seconds":1}', '[]'])(
    'starts fresh when %s was kept',
    (text) => {
      const { result } = renderHook(() => useRunStart(createProgress(text), () => FRESH));
      expect(result.current).toBe(FRESH);
    }
  );
});

describe('useKeepRun', () => {
  it('keeps each move with its time, and nothing before the first or after the last', () => {
    const progress = createProgress();

    const { rerender } = renderHook(
      ({ board, seconds }: { board: null | number[]; seconds: number }) =>
        useKeepRun(progress, board && { board }, seconds),
      { initialProps: { board: null as null | number[], seconds: 0 } }
    );

    expect(progress.text).toBe('');
    rerender({ board: [1, 0], seconds: 3 });
    expect(JSON.parse(progress.text)).toEqual({ board: [1, 0], seconds: 3 });
    rerender({ board: [1, 0], seconds: 4 });
    expect(JSON.parse(progress.text)).toEqual({ board: [1, 0], seconds: 3 });
    rerender({ board: null, seconds: 5 });
    expect(JSON.parse(progress.text)).toEqual({ board: [1, 0], seconds: 3 });
  });
});
