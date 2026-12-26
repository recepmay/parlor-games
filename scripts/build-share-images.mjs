// Draws the picture that a link to a game shows in a chat or on social media, `out/share/<slug>.png`.
// Runs after `next build` and takes the names, colours and icons from the finished pages, so a new
// game gets its picture by itself.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ImageResponse } from 'next/og.js';

const OUTPUT = fileURLToPath(new URL('../out/', import.meta.url));
const FOLDER = join(OUTPUT, 'share');
/** The same size as in `page-metadata.ts`. */
const SIZE = { height: 630, width: 1200 };

/** The dark side of Iris, see `styles/themes/palettes/iris.scss`. */
const COLOURS = { ground: '#131030', muted: '#cfcaee', text: '#f4f2ff' };
const CATEGORY_COLOURS = {
  bluff: { ink: '#121122', tile: '#fd9ac6' },
  brain: { ink: '#fff', tile: '#8259db' },
  quick: { ink: '#121122', tile: '#ff7c52' },
  trivia: { ink: '#121122', tile: '#fdc94b' },
  word: { ink: '#fff', tile: '#346aec' },
  world: { ink: '#121122', tile: '#59d5a1' },
};

const readFont = (file) => readFileSync(new URL(`./fonts/${file}`, import.meta.url));
const FONTS = [
  { data: readFont('bricolage-grotesque-800.woff'), name: 'Display', weight: 800 },
  { data: readFont('instrument-sans-500.woff'), name: 'Body', weight: 500 },
];

const TEXT_ENTITIES = { '&#x27;': "'", '&amp;': '&', '&gt;': '>', '&lt;': '<', '&quot;': '"' };
const toText = (html) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:#x27|amp|gt|lt|quot);/g, (entity) => TEXT_ENTITIES[entity]);

/** Every tile of the catalog on the home page, which has all that a picture shows. */
function readGames() {
  const html = readFileSync(join(OUTPUT, 'index.html'), 'utf8');

  return [
    ...html.matchAll(
      /<a [^>]*class="([^"]*)"[^>]*href="[^"]*\/games\/([\w-]+)\/"[^>]*>(.*?)<\/a>/gs
    ),
  ]
    .filter(([, classes]) => /_(leaf|arch|circle|pebble|pill|squircle|tab)\b/.test(classes))
    .map(([, classes, slug, content]) => ({
      category: Object.keys(CATEGORY_COLOURS).find((name) =>
        new RegExp(`_${name}\\b`).test(classes)
      ),
      icon: content.match(/<svg .*?<\/svg>/s)?.[0],
      slug,
      tagline: toText(content.match(/_tooltip\b.*<\/svg>(.*)$/s)?.[1] ?? ''),
      title: toText(content.match(/_title\b[^>]*>(.*?)<\/span>/s)?.[1] ?? ''),
    }));
}

const box = (style, ...children) => ({
  props: { children, style: { display: 'flex', ...style } },
  type: 'div',
});

/** The three shapes of the logo. */
const logo = () =>
  box(
    { alignItems: 'flex-end', gap: 8 },
    box({ background: '#346aec', borderRadius: '58% 42% 55% 45%', height: 36, width: 36 }),
    box({ background: '#ff7c52', borderRadius: '36px 36px 6px 6px', height: 48, width: 36 }),
    box({ background: '#fdc94b', borderRadius: '2px 14px 2px 8px', height: 36, width: 36 })
  );

function drawing({ category, icon, tagline, title }) {
  const { ink, tile } = CATEGORY_COLOURS[category];
  const picture = Buffer.from(icon.replaceAll('currentColor', ink)).toString('base64');

  return box(
    {
      alignItems: 'center',
      background: COLOURS.ground,
      color: COLOURS.text,
      gap: 64,
      height: '100%',
      padding: 72,
      width: '100%',
    },
    box(
      { flexDirection: 'column', height: '100%', justifyContent: 'space-between', width: 600 },
      box(
        { flexDirection: 'column', gap: 24, paddingTop: 24 },
        box(
          {
            fontFamily: 'Display',
            fontSize: title.length > 14 ? 84 : 108,
            letterSpacing: -3,
            lineHeight: 1,
          },
          title
        ),
        box({ color: COLOURS.muted, fontFamily: 'Body', fontSize: 38, lineHeight: 1.35 }, tagline)
      ),
      box(
        { alignItems: 'center', fontFamily: 'Display', fontSize: 48, gap: 20, letterSpacing: -1.5 },
        logo(),
        'Bentolino'
      )
    ),
    box(
      {
        alignItems: 'center',
        background: tile,
        borderRadius: '24px 160px 24px 72px',
        height: 392,
        justifyContent: 'center',
        width: 392,
      },
      {
        props: { height: 232, src: `data:image/svg+xml;base64,${picture}`, width: 232 },
        type: 'img',
      }
    )
  );
}

const games = readGames();
const unreadable = games.filter(
  ({ category, icon, tagline, title }) => !category || !icon || !tagline || !title
);
if (games.length === 0 || unreadable.length > 0) {
  throw new Error(
    `The tiles on the home page look different from what this script expects: ${unreadable.map(({ slug }) => slug).join(', ') || 'none found'}`
  );
}

mkdirSync(FOLDER, { recursive: true });
for (const game of games) {
  const response = new ImageResponse(drawing(game), { ...SIZE, fonts: FONTS });
  writeFileSync(join(FOLDER, `${game.slug}.png`), Buffer.from(await response.arrayBuffer()));
}
console.log(`share: ${games.length} pictures`);
