'use client';

import { type RefObject, useEffect } from 'react';

/** Content that shrinks to less than this share of its height is another screen, not a missing line. */
const OTHER_SCREEN_SHARE = 0.7;

/**
 * Keeps a box as tall as its content has ever been, so a button or line that goes away does not pull up
 * everything below the box. It starts again when the width or `resetKey` changes, and
 * when a much shorter screen takes over, which would otherwise stand in a large empty box.
 *
 * `boxRef` gets the minimum height; `contentRef` is its only child and is measured at its natural height.
 */
export function useHeightFloor(
  boxRef: RefObject<HTMLElement | null>,
  contentRef: RefObject<HTMLElement | null>,
  resetKey: string
) {
  useEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    if (!box || !content || typeof ResizeObserver === 'undefined') return;

    let tallest = 0;
    let lastWidth = 0;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { height, width } = entry.contentRect;
      const isOtherScreen = width !== lastWidth || height < tallest * OTHER_SCREEN_SHARE;
      tallest = isOtherScreen ? height : Math.max(tallest, height);
      lastWidth = width;
      box.style.minHeight = `${tallest}px`;
    });

    observer.observe(content);

    return () => {
      observer.disconnect();
      box.style.minHeight = '';
    };
  }, [boxRef, contentRef, resetKey]);
}
