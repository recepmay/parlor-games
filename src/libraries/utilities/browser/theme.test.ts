// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  applyLook,
  PAGE_COLOURS,
  PALETTE_KEY,
  readLook,
  switchPalette,
  switchTheme,
  THEME_KEY,
  THEME_SCRIPT,
} from './theme';

const root = document.documentElement;
const barColour = () => document.querySelector('meta')?.getAttribute('content');

/** Lets everything that waits for a promise happen. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

const useLightDevice = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('light') }));

beforeEach(() => {
  window.localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.palette;
  document.head.innerHTML = '<meta name="theme-color" content="#000000">';
});

afterEach(() => vi.unstubAllGlobals());

describe('the look of the site', () => {
  it('is dark iris until something else is chosen, also with nonsense in the storage', () => {
    expect(readLook()).toEqual({ palette: 'iris', theme: 'dark' });
    window.localStorage.setItem(THEME_KEY, 'purple');
    window.localStorage.setItem(PALETTE_KEY, 'toString');
    expect(readLook()).toEqual({ palette: 'iris', theme: 'dark' });
  });

  it('changes the page and the colour of the browser, and is kept', () => {
    switchTheme('light', document.body);
    switchPalette('cocoa', document.body);

    expect(root.dataset).toMatchObject({ palette: 'cocoa', theme: 'light' });
    expect(barColour()).toBe(PAGE_COLOURS.cocoa.light);
    expect(readLook()).toEqual({ palette: 'cocoa', theme: 'light' });

    applyLook({ palette: 'tide', theme: 'dark' });
    expect(barColour()).toBe(PAGE_COLOURS.tide.dark);
  });

  it('follows the device for somebody who chose that', () => {
    useLightDevice();
    expect(readLook().theme).toBe('dark');
    switchTheme('auto', document.body);
    expect(root.dataset.theme).toBe('light');
  });

  it('is changed inside one transition where the browser has them', async () => {
    const startViewTransition = vi.fn((change: () => void) => {
      change();

      return {
        finished: Promise.resolve(),
        ready: Promise.reject(new Error('skipped')),
        updateCallbackDone: Promise.resolve(),
      };
    });

    Object.assign(document, { startViewTransition });
    switchPalette('peony', document.body);

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(root.dataset.palette).toBe('peony');
    await settle();
    Reflect.deleteProperty(document, 'startViewTransition');
  });

  it('never starts a second transition during the first, and keeps both changes', async () => {
    const changed = Promise.withResolvers<void>();
    const finished = Promise.withResolvers<void>();
    let changeLater = () => {};

    const startViewTransition = vi.fn((change: () => void) => {
      changeLater = change;

      return {
        finished: finished.promise,
        ready: Promise.reject(new Error('skipped')),
        updateCallbackDone: changed.promise,
      };
    });

    Object.assign(document, { startViewTransition });
    switchPalette('peony', document.body);
    switchTheme('light', document.body);
    // The browser makes the first change a moment later.
    changeLater();
    changed.resolve();
    await settle();

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(root.dataset).toMatchObject({ palette: 'peony', theme: 'light' });

    finished.resolve();
    await settle();
    switchPalette('tide', document.body);
    expect(startViewTransition).toHaveBeenCalledTimes(2);
    finished.resolve();
    await settle();
    Reflect.deleteProperty(document, 'startViewTransition');
  });

  it('is set before the page is drawn', () => {
    useLightDevice();
    window.localStorage.setItem(THEME_KEY, 'auto');
    window.localStorage.setItem(PALETTE_KEY, 'matcha');
    // The same text the browser runs from the page.
    window.eval(THEME_SCRIPT);

    expect(root.dataset).toMatchObject({ palette: 'matcha', theme: 'light' });
    expect(barColour()).toBe(PAGE_COLOURS.matcha.light);
  });
});
