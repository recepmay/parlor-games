import { wantsLessMotion } from '@/libraries/utilities/browser/motion';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';

/** How bright the page is. */
export type Theme = 'dark' | 'light';

/** What somebody chose: one of the two, or whatever the device uses at the moment. */
export type ThemeChoice = 'auto' | Theme;

export const THEME_KEY = 'bentolino:theme';
export const THEME_CHOICES: readonly ThemeChoice[] = ['dark', 'light', 'auto'];

/** The sets of colours, see `styles/themes/palettes/`. Each has a dark and a light side. */
export const PALETTES = ['iris', 'tide', 'cocoa', 'matcha', 'peony', 'cloud'] as const;

export type Palette = (typeof PALETTES)[number];

export const PALETTE_KEY = 'bentolino:palette';
export const DEFAULT_PALETTE: Palette = 'iris';

/** The colour of the browser's own bars: the page behind each palette, `--mist-100`. */
export const PAGE_COLOURS: Readonly<Record<Palette, Readonly<Record<Theme, string>>>> = {
  cloud: { dark: '#161719', light: '#f6f6f3' },
  cocoa: { dark: '#1f1510', light: '#fbf5ec' },
  iris: { dark: '#131030', light: '#f5f5fc' },
  matcha: { dark: '#101a12', light: '#f4f8eb' },
  peony: { dark: '#20111e', light: '#fcf3f8' },
  tide: { dark: '#021b1f', light: '#eef8f9' },
};

export const DEFAULT_PAGE_COLOUR = PAGE_COLOURS[DEFAULT_PALETTE].dark;

const LIGHT_DEVICE_QUERY = '(prefers-color-scheme: light)';

/** Two looks between which the page changes. */
export interface Look {
  palette: Palette;
  theme: Theme;
}

const REVEAL_MILLISECONDS = 400;

/** Bentolino is dark until somebody chooses otherwise. */
export const themeChoiceFrom = (text: string): ThemeChoice =>
  THEME_CHOICES.find((choice) => choice === text) ?? 'dark';

export const paletteFrom = (text: string): Palette =>
  PALETTES.find((palette) => palette === text) ?? DEFAULT_PALETTE;

const deviceIsLight = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.(LIGHT_DEVICE_QUERY).matches === true;

/** The brightness that belongs to a choice right now. */
export const themeOf = (choice: ThemeChoice): Theme =>
  choice === 'auto' ? (deviceIsLight() ? 'light' : 'dark') : choice;

export const readLook = (): Look => ({
  palette: paletteFrom(readStoredText(PALETTE_KEY)),
  theme: themeOf(themeChoiceFrom(readStoredText(THEME_KEY))),
});

/** Calls the listener when the device goes from light to dark or back, such as in the evening. */
export function subscribeToDevice(listener: () => void): () => void {
  const query = window.matchMedia?.(LIGHT_DEVICE_QUERY);
  query?.addEventListener?.('change', listener);

  return () => query?.removeEventListener?.('change', listener);
}

/**
 * Runs while the page is still being read, before anything is drawn, so that the page never starts
 * with a flash of other colours.
 */
export const THEME_SCRIPT = `try{const c=${JSON.stringify(PAGE_COLOURS)},t=localStorage.getItem('${THEME_KEY}'),p=localStorage.getItem('${PALETTE_KEY}'),k=c[p]?p:'${DEFAULT_PALETTE}',l=t==='light'||t==='auto'&&matchMedia('${LIGHT_DEVICE_QUERY}').matches?'light':'dark',d=document.documentElement.dataset;d.palette=k;d.theme=l;document.querySelector('meta[name=theme-color]')?.setAttribute('content',c[k][l])}catch{}`;

export function applyLook({ palette, theme }: Look): void {
  const { dataset } = document.documentElement;
  if (dataset.palette === palette && dataset.theme === theme) return;
  dataset.palette = palette;
  dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', PAGE_COLOURS[palette][theme]);
}

/** What the page looks like now, also where nothing can be kept. */
const shownLook = (): Look => {
  const { palette, theme } = document.documentElement.dataset;

  return { palette: paletteFrom(palette ?? ''), theme: theme === 'light' ? 'light' : 'dark' };
};

/** Keeps a choice of brightness and shows it, see `changeLook`. */
export const switchTheme = (choice: ThemeChoice, origin: Element): void =>
  changeLook(THEME_KEY, choice, { theme: themeOf(choice) }, origin);

/** Keeps a choice of colours and shows them, see `changeLook`. */
export const switchPalette = (palette: Palette, origin: Element): void =>
  changeLook(PALETTE_KEY, palette, { palette }, origin);

/** The change that is being shown at the moment. */
let runningChange: null | ViewTransition = null;

/**
 * Keeps a choice and changes the page to it. The new colours open as a circle from the given element.
 * Everything changes in one picture, so no part of the page is ever behind the others. Without that
 * ability, or for people who asked for less motion, the change is immediate. It is
 * too while an earlier circle still opens: two at the same time can crash the tab in Chrome.
 */
function changeLook(key: string, value: string, look: Partial<Look>, origin: Element): void {
  const change = () => {
    applyLook({ ...shownLook(), ...look });
    writeStoredText(key, value);
  };

  if (!('startViewTransition' in document) || wantsLessMotion()) {
    change();

    return;
  }

  if (runningChange) {
    // After the first change, because this one adds to it.
    void runningChange.updateCallbackDone.then(change, change);

    return;
  }

  const { height, left, top, width } = origin.getBoundingClientRect();
  const centreX = left + width / 2;
  const centreY = top + height / 2;

  const farthestCorner = Math.hypot(
    Math.max(centreX, window.innerWidth - centreX),
    Math.max(centreY, window.innerHeight - centreY)
  );

  const circle = (radius: number) => `circle(${radius}px at ${centreX}px ${centreY}px)`;

  const transition = document.startViewTransition(change);
  runningChange = transition;

  const forget = () => {
    runningChange = null;
  };

  void transition.finished.then(forget, forget);

  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [circle(0), circle(farthestCorner)] },
        {
          duration: REVEAL_MILLISECONDS,
          easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // The tab is hidden, for example. The theme is set anyway.
    });
}
