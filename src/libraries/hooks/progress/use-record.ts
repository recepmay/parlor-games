'use client';

import { useCallback, useSyncExternalStore } from 'react';

import type { Outcome } from '@/types/game';

import { STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';

export interface GameRecord {
  draw: number;
  lose: number;
  win: number;
}

const EMPTY: GameRecord = { draw: 0, lose: 0, win: 0 };
const storageKey = (slug: string) => `bentolino:record:${slug}`;
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: null | string; value: GameRecord }>();

/** Win/lose/draw tally kept in localStorage, safe for SSR (server snapshot is empty). */
export function useRecord(slug: string) {
  const record = useSyncExternalStore(
    subscribe,
    () => read(slug),
    () => EMPTY
  );

  const add = useCallback(
    (outcome: Outcome) => {
      const next = { ...read(slug), [outcome]: read(slug)[outcome] + 1 };

      try {
        window.localStorage.setItem(storageKey(slug), JSON.stringify(next));
      } catch {
        /* ignore: records are a nicety */
      }

      listeners.forEach((listener) => listener());
    },
    [slug]
  );

  return { add, record };
}

/** The record as it is now, for a moment that is not a render. */
export const readRecord = (slug: string): GameRecord => read(slug);

function read(slug: string): GameRecord {
  let raw: null | string = null;

  try {
    raw = window.localStorage.getItem(storageKey(slug));
  } catch {
    return EMPTY; // storage blocked (private mode etc.)
  }

  const cached = cache.get(slug);
  if (cached && cached.raw === raw) return cached.value;
  let value = EMPTY;

  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<GameRecord>;
      value = {
        draw: Number(parsed.draw) || 0,
        lose: Number(parsed.lose) || 0,
        win: Number(parsed.win) || 0,
      };
    } catch {
      value = EMPTY;
    }
  }

  cache.set(slug, { raw, value });

  return value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  window.addEventListener(STORED_TEXT_EVENT, listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
    window.removeEventListener(STORED_TEXT_EVENT, listener);
  };
}
