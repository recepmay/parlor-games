'use client';

import { type MouseEvent, type PointerEvent, useEffect, useRef } from 'react';

const LONG_PRESS_MS = 420;
/** A finger is never quite still. Further than this, somebody is scrolling. */
const MOST_MOVEMENT = 10;

interface Press {
  isLong: boolean;
  timer: number;
  x: number;
  y: number;
}

/**
 * A second action for a button: hold it with a finger, or press the right mouse button. Browsers differ
 * in which of these they report, and some report both, so the action is taken once for each press.
 */
export function useLongPress<Target>(onLongPress: (target: Target) => void) {
  const press = useRef<null | Press>(null);

  const forgetTimer = () => window.clearTimeout(press.current?.timer);
  useEffect(() => forgetTimer, []);

  return (target: Target) => ({
    /** The click that ends a long press is not a click. */
    onClickCapture: (event: MouseEvent) => {
      if (press.current?.isLong) {
        event.preventDefault();
        event.stopPropagation();
      }

      press.current = null;
    },
    onContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      forgetTimer();
      if (press.current?.isLong) return;
      if (press.current) press.current.isLong = true;
      onLongPress(target);
    },
    onPointerCancel: forgetTimer,
    onPointerDown: (event: PointerEvent) => {
      forgetTimer();
      press.current = null;
      if (event.pointerType === 'mouse') return;

      press.current = {
        isLong: false,
        timer: window.setTimeout(() => {
          if (press.current) press.current.isLong = true;
          onLongPress(target);
        }, LONG_PRESS_MS),
        x: event.clientX,
        y: event.clientY,
      };
    },
    onPointerMove: (event: PointerEvent) => {
      const start = press.current;
      if (!start) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > MOST_MOVEMENT) forgetTimer();
    },
    onPointerUp: forgetTimer,
  });
}
