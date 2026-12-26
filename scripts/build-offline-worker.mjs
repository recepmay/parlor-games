// Writes the offline worker into the built site, with the list of files it can save.
// Runs after `next build`, see the build script in package.json.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const OUTPUT = new URL('../out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const WORKER_FILE = 'service-worker.js';
/** Pages that open without internet even if they were never visited. */
const SHELL_PAGES = [
  '',
  'offline/',
  'results/',
  'scoreboard/',
  'daily/',
  'daily/word/',
  'daily/puzzle/',
  'daily/score/',
];
/** Only for search engines, link previews and debugging. */
const LEFT_OUT =
  /(^|\/)(robots\.txt|sitemap\.xml|404\.html|opengraph-image[^/]*|service-worker\.js)$|\.map$|^(404|_not-found|screenshots|share|third-party)\//;

const listFiles = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory()
      ? listFiles(path)
      : [relative(OUTPUT, path).replaceAll('\\', '/')];
  });

// A page is asked for by its folder, so that is the name it is saved under.
const toRequestName = (file) => file.replace(/(^|\/)index\.html$/, '$1');

const files = listFiles(OUTPUT).filter((file) => !LEFT_OUT.test(file));
const all = files.map(toRequestName);

const shell = new Set(SHELL_PAGES);
for (const page of SHELL_PAGES) {
  const html = readFileSync(join(OUTPUT, page, 'index.html'), 'utf8');
  for (const [asset] of html.matchAll(/_next\/static\/[\w./~-]+\.\w+/g)) shell.add(asset);
}
for (const file of files) if (/\.woff2$/.test(file) && file.includes('latin-w')) shell.add(file);

const missing = [...shell].filter((file) => !all.includes(file));
if (missing.length > 0) throw new Error(`Not in the built site: ${missing.join(', ')}`);

const version = createHash('sha256');
for (const file of files) version.update(file).update(readFileSync(join(OUTPUT, file)));

const template = readFileSync(new URL('./service-worker.js', import.meta.url), 'utf8');
const worker = template
  .replace('__VERSION__', version.digest('hex').slice(0, 12))
  .replace('/* __FILES__ */ { all: [], shell: [] }', () =>
    JSON.stringify({ all, shell: [...shell] })
  );
writeFileSync(join(OUTPUT, WORKER_FILE), worker);
console.log(`${WORKER_FILE}: ${all.length} files, ${shell.size} of them saved on the first visit`);
