'use client';

import classNames from 'classnames';
import { type RefObject, useLayoutEffect, useRef } from 'react';

import Icon from '@/components/atoms/icon/icon';

import styles from './outcome-toast.module.scss';
import { topBeside } from './toast-place';

export interface OutcomeToastProps {
  /** Holds the result as its last element. The message keeps some room between them. */
  besideRef?: RefObject<HTMLElement | null>;
  subtitle?: string;
  title: string;
  /** `win` pops in green with a crown; `lose` drops in red with a sad face. */
  tone: 'lose' | 'win';
}

/**
 * A playful message that pops in at the top of the screen when a match ends and leaves again by itself
 * after `--toast-total` (see the CSS). It floats above the page, takes no layout space and never
 * intercepts input. Purely visual: the ResultPanel carries the same news as live text, so this is
 * hidden from assistive tech.
 */
function OutcomeToast({ besideRef, subtitle, title, tone }: OutcomeToastProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  // The result stands at another place on every screen. The page can still move when a match has just
  // ended, and somebody can scroll, so the message follows.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const card = root?.firstElementChild;
    if (!root || !card || !besideRef) return;

    const keepRoom = () => {
      root.style.removeProperty('inset-block-start');
      const result = besideRef.current?.lastElementChild;
      if (!result) return;
      // The card is still moving to its place, so only its width comes from the card itself.
      const { bottom, top } = root.getBoundingClientRect();
      const { left, right } = card.getBoundingClientRect();
      const gap = Number.parseFloat(getComputedStyle(root).paddingBlockEnd) || 0;
      const message = { bottom: bottom - gap, left, right, top };

      const place = topBeside(message, result.getBoundingClientRect(), {
        gap,
        screenHeight: window.innerHeight,
      });

      if (place !== null) root.style.insetBlockStart = `${place}px`;
    };

    keepRoom();
    window.addEventListener('scroll', keepRoom, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(keepRoom);
    observer?.observe(document.body);

    return () => {
      window.removeEventListener('scroll', keepRoom);
      observer?.disconnect();
    };
  }, [besideRef]);

  return (
    <div
      aria-hidden="true"
      className={classNames(styles.root, tone === 'win' ? styles.win : styles.lose)}
      data-outcome-message
      ref={rootRef}
    >
      <div className={styles.card}>
        <div className={styles.badge}>
          <Icon
            className={styles.icon}
            name={tone === 'win' ? 'crown' : 'sad'}
            size={28}
            strokeWidth={2.25}
          />
        </div>

        <div className={styles.text}>
          <p className={styles.title}>{title}</p>

          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

OutcomeToast.displayName = 'OutcomeToast';

export default OutcomeToast;
