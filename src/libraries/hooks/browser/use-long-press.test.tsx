// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLongPress } from './use-long-press';

const onClick = vi.fn();
const onLongPress = vi.fn();

function Example() {
  const longPress = useLongPress<string>(onLongPress);

  return (
    <button {...longPress('square')} onClick={onClick} type="button">
      {'Press'}
    </button>
  );
}

const TOUCH = { clientX: 5, clientY: 5, pointerType: 'touch' };
const wait = (milliseconds: number) => act(() => void vi.advanceTimersByTime(milliseconds));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  render(<Example />);
});

afterEach(() => void vi.useRealTimers());

describe('useLongPress', () => {
  it('is a click when the finger leaves soon', () => {
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, TOUCH);
    wait(100);
    fireEvent.pointerUp(button, TOUCH);
    fireEvent.click(button);
    wait(1000);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it('is one long press, also when the browser reports a context menu as well', () => {
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, TOUCH);
    wait(500);
    fireEvent.contextMenu(button);
    fireEvent.pointerUp(button, TOUCH);
    fireEvent.click(button);
    expect(onLongPress).toHaveBeenCalledExactlyOnceWith('square');
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, TOUCH);
    fireEvent.pointerUp(button, TOUCH);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is nothing when the finger moves away', () => {
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, TOUCH);
    fireEvent.pointerMove(button, { ...TOUCH, clientY: 60 });
    wait(1000);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it('is also the right mouse button, and the next click counts', () => {
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, { pointerType: 'mouse' });
    expect(fireEvent.contextMenu(button)).toBe(false);
    fireEvent.click(button);
    expect(onLongPress).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
