// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useSidewaysSteering } from './use-sideways-steering';

const press = (type: 'keydown' | 'keyup', key: string) =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent(type, { key }));
  });

describe('useSidewaysSteering', () => {
  it('follows the arrow keys and A and D', () => {
    const { result } = renderHook(() => useSidewaysSteering(true));

    press('keydown', 'ArrowLeft');
    expect(result.current.direction.current).toBe(-1);
    press('keydown', 'd');
    expect(result.current.direction.current).toBe(1);
  });

  it('stops when the key that set the direction is let go', () => {
    const { result } = renderHook(() => useSidewaysSteering(true));

    press('keydown', 'ArrowRight');
    press('keyup', 'ArrowRight');

    expect(result.current.direction.current).toBe(0);
  });

  it('keeps going when a different key is let go', () => {
    const { result } = renderHook(() => useSidewaysSteering(true));

    press('keydown', 'ArrowRight');
    press('keyup', 'ArrowLeft');

    expect(result.current.direction.current).toBe(1);
  });

  it('ignores the keyboard while not enabled', () => {
    const { result } = renderHook(() => useSidewaysSteering(false));

    press('keydown', 'ArrowLeft');

    expect(result.current.direction.current).toBe(0);
  });

  it('can be set from a touch control', () => {
    const { result } = renderHook(() => useSidewaysSteering(true));

    act(() => result.current.hold(-1));
    expect(result.current.direction.current).toBe(-1);
    act(() => result.current.hold(0));
    expect(result.current.direction.current).toBe(0);
  });
});
