// Looks through the built site for what visitors and search engines would trip over. Runs at the end
// of `npm run build`, so a site with such a mistake is never published.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const OUTPUT = fileURLToPath(new URL('../out/', import.meta.url));
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const SITE = `${process.env.NEXT_PUBLIC_SITE_ORIGIN || 'http://localhost:3000'}${BASE_PATH}`;
/** The code a page asks for at once, compressed. More than this is felt on a slow phone. */
const MOST_SCRIPT_KILOBYTES = 290;

const problems = [];
const report = (page, problem) => problems.push(`${page || '/'}: ${problem}`);

const listPages = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === '_next' ? [] : listPages(path);

    return name === 'index.html' ? [relative(OUTPUT, folder).replaceAll('\\', '/')] : [];
  });

const firstMatch = (text, pattern) => text.match(pattern)?.[1];

/** The file behind an address on this site, or undefined for an address somewhere else. */
function fileFor(address) {
  const path = address.startsWith(SITE) ? address.slice(SITE.length) : address;
  if (!path.startsWith('/')) return undefined;
  if (path.startsWith('//')) return undefined;
  const inSite = path.startsWith(`${BASE_PATH}/`) ? path.slice(BASE_PATH.length) : path;
  const file = decodeURI(inSite.replace(/[?#].*$/, ''));

  return file.endsWith('/') ? `${file}index.html` : file;
}

const sizes = new Map();
function kilobytesOf(file) {
  if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(join(OUTPUT, file))).length / 1024);

  return sizes.get(file);
}

const inSitemap = new Set(
  [...readFileSync(join(OUTPUT, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, address]) => address
  )
);

const pages = listPages(OUTPUT).filter((page) => !/^(404|_not-found)$/.test(page));
const pageOfText = new Map();
let largest = { kilobytes: 0, page: '' };

for (const page of pages) {
  const html = readFileSync(join(OUTPUT, page, 'index.html'), 'utf8');
  const canonical = firstMatch(html, /<link rel="canonical" href="([^"]*)"/);

  // What a search engine shows.
  if (canonical && inSitemap.has(canonical)) {
    inSitemap.delete(canonical);
    const texts = {
      description: firstMatch(html, /<meta name="description" content="([^"]*)"/),
      title: firstMatch(html, /<title>(.*?)<\/title>/),
    };

    for (const [kind, text] of Object.entries(texts)) {
      if (!text) report(page, `has no ${kind}`);
      else if (pageOfText.has(text))
        report(page, `has the ${kind} of ${pageOfText.get(text) || '/'}`);
      else pageOfText.set(text, page);
    }
  }

  if (!/<h1[\s>]/.test(html)) report(page, 'has no main heading');

  // What it points to.
  const addresses = [
    ...html.matchAll(/<(?:a|img|link|script)\b[^>]*?\s(?:href|src)="([^"]*)"/g),
    ...html.matchAll(/<meta property="og:image" content="([^"]*)"/g),
  ].map(([, address]) => address.replaceAll('&amp;', '&'));

  for (const address of new Set(addresses)) {
    const file = fileFor(address);
    if (file && !existsSync(join(OUTPUT, file)))
      report(page, `points to ${address}, which is not there`);
  }

  for (const [, data] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      JSON.parse(data);
    } catch {
      report(page, 'has data for search engines that cannot be read');
    }
  }

  // What it weighs.
  const scripts = new Set(
    [...html.matchAll(/<script\b(?![^>]*nomodule)[^>]*\ssrc="([^"]*)"/gi)].map(([, address]) =>
      fileFor(address)
    )
  );
  let kilobytes = 0;
  for (const file of scripts)
    if (file && existsSync(join(OUTPUT, file))) kilobytes += kilobytesOf(file);
  if (kilobytes > largest.kilobytes) largest = { kilobytes, page };
  if (kilobytes > MOST_SCRIPT_KILOBYTES) {
    report(
      page,
      `asks for ${Math.round(kilobytes)} KB of code, more than ${MOST_SCRIPT_KILOBYTES} KB`
    );
  }
}

for (const address of inSitemap)
  report('sitemap.xml', `names ${address}, which no page calls its own`);

if (problems.length > 0) {
  console.error(`The built site has ${problems.length} problems:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `check: ${pages.length} pages, no broken links, at most ${Math.round(largest.kilobytes)} KB of code (${largest.page || '/'})`
);
