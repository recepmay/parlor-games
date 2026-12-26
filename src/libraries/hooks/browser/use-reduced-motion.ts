'use client';

import { useSyncExternalStore } from 'react';

import { LESS_MOTION_QUERY, wantsLessMotion } from '@/libraries/utilities/browser/motion';
import { STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';

/**
 * True when the player asked for less motion, on this site or on their device. Games keep the motion
 * that the rules depend on and drop decoration such as screen shake, flashes and parallax.
 */
export const useReducedMotion = (): boolean =>
  useSyncExternalStore(subscribe, wantsLessMotion, () => false);

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(LESS_MOTION_QUERY);
  query?.addEventListener('change', onChange);
  window.addEventListener(STORED_TEXT_EVENT, onChange);

  return () => {
    query?.removeEventListener('change', onChange);
    window.removeEventListener(STORED_TEXT_EVENT, onChange);
  };
}
