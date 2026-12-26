'use client';

import { useEffect, useRef } from 'react';

type KeyHandler = (event: KeyboardEvent) => void;

/**
 * Subscribes to window key events. By default ignores events from text fields
 * so game shortcuts never fight with typing.
 */
export function useWindowKey(
  type: 'keydown' | 'keyup',
  handler: KeyHandler,
  { allowInInputs = false, enabled = true }: { allowInInputs?: boolean; enabled?: boolean } = {}
) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;

    const listener = (event: KeyboardEvent) => {
      if (!allowInInputs && isTypingTarget(event.target)) return;
      ref.current(event);
    };

    window.addEventListener(type, listener);

    return () => window.removeEventListener(type, listener);
  }, [type, enabled, allowInInputs]);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  return target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName);
}
