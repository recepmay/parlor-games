import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PAGE_COLOURS, PALETTES } from '@/libraries/utilities/browser/theme';

const SOURCE = 'src';

const files = readdirSync(SOURCE, { encoding: 'utf8', recursive: true })
  .filter((file) => /\.(scss|tsx?)$/.test(file))
  .map((file) => ({ file, text: readFileSync(join(SOURCE, file), 'utf8') }));

const styleSheets = files.filter(({ file }) => file.endsWith('.scss'));

/** The colours of one part of a palette, as they stand in its mixin. */
const readColours = (palette: string, mixin: string): ReadonlyMap<string, string> => {
  const text = readFileSync(join(SOURCE, `styles/themes/palettes/${palette}.scss`), 'utf8');
  const start = text.indexOf(`@mixin ${mixin}`);
  const body = text.slice(start, text.indexOf('\n}', start));

  return new Map(
    [...body.matchAll(/(--[\w-]+): (#[0-9a-f]+);/g)].map((match) => [
      match[1] ?? '',
      match[2] ?? '',
    ])
  );
};

const luminance = (hex: string): number => {
  const digits = hex.length === 4 ? hex.replace(/[0-9a-f]/g, '$&$&') : hex;

  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((place) => {
    const channel = parseInt(digits.slice(place, place + 2), 16) / 255;

    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (first: string, second: string): number => {
  const [darker = 0, lighter = 0] = [luminance(first), luminance(second)].toSorted(
    (one, other) => one - other
  );

  return (lighter + 0.05) / (darker + 0.05);
};

const SURFACES = ['--mist-0', '--mist-50', '--mist-100'];
/** Fills that text also stands on, such as a chosen filter. */
const FILLS = ['--ink-50', '--ink-100'];
const WHITE_TEXT_HUES = ['cobalt', 'crimson', 'grape', 'red'];
const DARK_TEXT_HUES = ['flame', 'mint', 'rose', 'sun'];
const TILES = ['word', 'brain', 'quick', 'world', 'trivia', 'bluff'].map((name) => `tile-${name}`);

describe('style sheets', () => {
  it('use only custom properties that exist', () => {
    const defined = new Set(
      files.flatMap(({ text }) =>
        [...text.matchAll(/(--[\w-]+)['"]?\s*:/g)].map((match) => match[1])
      )
    );

    const missing = styleSheets.flatMap(({ file, text }) =>
      [...text.matchAll(/var\((--[\w-]+)\)/g)]
        .filter((match) => !defined.has(match[1]))
        .map((match) => `${file}: ${match[1]}`)
    );

    expect(missing).toEqual([]);
  });
});

describe.each(PALETTES)('the palette %s', (palette) => {
  const shared = readColours(palette, 'shared');
  const shade = (name: string) => shared.get(name) ?? '';

  it('has the same colours as every other palette', () => {
    for (const mixin of ['shared', 'dark-colours', 'light-colours']) {
      expect([...readColours(palette, mixin).keys()]).toEqual([
        ...readColours('iris', mixin).keys(),
      ]);
    }
  });

  it('has fills that carry their text', () => {
    const pairs = [
      ...[...WHITE_TEXT_HUES, 'hold'].map((hue) => [`--${hue}-500`, '--on-brand']),
      ...[...DARK_TEXT_HUES, 'accent', 'go', 'again'].map((hue) => [`--${hue}-500`, '--on-bright']),
      ...[...WHITE_TEXT_HUES, ...DARK_TEXT_HUES].map((hue) => [`--${hue}-300`, '--on-bright']),
      ...TILES.map((tile) => [`--${tile}-500`, `--${tile}-ink`]),
      ...['--band-from', '--band-to', '--won-ground', '--lost-ground'].map((name) => [
        name,
        '--on-brand',
      ]),
    ];

    const weak = pairs.filter(([fill = '', text = '']) => contrast(shade(fill), shade(text)) < 4.5);

    expect(weak).toEqual([]);
  });

  it.each(['dark', 'light'] as const)('is told to the browser in the %s', (theme) => {
    expect(PAGE_COLOURS[palette][theme]).toBe(
      readColours(palette, `${theme}-colours`).get('--mist-100')
    );
  });
});

const SIDES = PALETTES.flatMap((palette) =>
  ['dark', 'light'].map((theme) => [palette, theme] as const)
);

describe.each(SIDES)('%s in the %s', (palette, theme) => {
  const colours = readColours(palette, `${theme}-colours`);
  const colour = (name: string) => colours.get(name) ?? '';

  /** Every pair with less contrast than it needs. */
  const tooWeak = (names: readonly string[], grounds: readonly string[], minimum: number) =>
    names.flatMap((name) =>
      grounds
        .filter((ground) => contrast(colour(name), colour(ground)) < minimum)
        .map((ground) => `${name} on ${ground}`)
    );

  it('has text that can be read on every surface', () => {
    const texts = ['--ink-950', '--ink-900', '--ink-800', '--ink-600', '--ink-500'];
    expect(tooWeak(texts, [...SURFACES, ...FILLS], 4.5)).toEqual([]);
  });

  it('has coloured words that can be read on every surface and on their own tint', () => {
    const weak = [...WHITE_TEXT_HUES, ...DARK_TEXT_HUES, 'accent', ...TILES].flatMap((hue) =>
      tooWeak([`--${hue}-text`], [...SURFACES, ...FILLS, `--${hue}-100`], 4.5)
    );

    expect(weak).toEqual([]);
  });

  it('has outlines and small signs that can be seen', () => {
    const signs = ['--control-line', '--flame-accent', '--sun-accent'];
    expect(tooWeak(signs, SURFACES, 3)).toEqual([]);
  });
});
