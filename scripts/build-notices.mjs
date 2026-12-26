// Writes what the licences of others ask for into the built site: their copyright notices, and the
// one list that has to stay free for everybody. Runs after `next build`, see package.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUTPUT = join(ROOT, 'out/third-party');
const GAME_DATA = join(ROOT, 'src/libraries/constants/game-data');

/** Licences that ask for no more than their notice. Anything else has to be looked at by a person. */
const NOTICE_LICENCES = [
  '0BSD',
  'Apache-2.0',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'OFL-1.1',
  'Unlicense',
];

/** Packages that only help to build the site or to run something in a terminal. */
const NOT_SHIPPED = new Set(['commander', 'pngjs', 'sass', 'yargs']);
/** Next.js needs many packages on the computer that builds the site, but ships only these. */
const SHIPPED_BY_NEXT = ['@swc/helpers', 'styled-jsx'];
/** Packages that data files of the games were made from, see `generate-data.mjs`. */
const DATA_SOURCES = ['turkey-map-react'];

const readPackage = (folder) => JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
const folderOf = (name) => join(ROOT, 'node_modules', name);

/** A package and everything it brings along, by name. */
function collect(name, found = new Map()) {
  if (found.has(name) || NOT_SHIPPED.has(name) || !existsSync(folderOf(name))) return found;
  const details = readPackage(folderOf(name));
  found.set(name, details);
  const needed = name === 'next' ? SHIPPED_BY_NEXT : Object.keys(details.dependencies ?? {});
  for (const next of needed) collect(next, found);

  return found;
}

function noticeOf([name, details]) {
  if (!NOTICE_LICENCES.includes(details.license)) {
    throw new Error(
      `${name} has the licence ${details.license}. Read it, then see instructions/11-legal.md.`
    );
  }

  const folder = folderOf(name);
  const file = readdirSync(folder).find((entry) => /^licen[cs]e(\.|-mit|$)/i.test(entry));
  const text = file
    ? readFileSync(join(folder, file), 'utf8').trim()
    : `Licence: ${details.license}`;

  return `${name} ${details.version}\n${'-'.repeat(60)}\n${text}`;
}

const packages = new Map();
const shipped = [...Object.keys(readPackage(ROOT).dependencies), ...DATA_SOURCES];
for (const name of shipped) collect(name, packages);

const wordChainNotice = readFileSync(
  join(ROOT, 'src/components/modules/word-chain/word-chain.words.license.txt'),
  'utf8'
).trim();

const notices = [
  `Bentolino uses work of others. Everything else is © 2026 Bentolino, all rights reserved.`,
  `List of countries (countries.json, next to this file)
${'-'.repeat(60)}
Made from world-countries by Mohammed Le Doze, https://github.com/mledoze/countries, which is made
available under the Open Database License: https://opendatacommons.org/licenses/odbl/1-0/. Any rights
in individual contents of the database are licensed under the Database Contents License:
https://opendatacommons.org/licenses/dbcl/1-0/. Bentolino chose, renamed and shortened entries. You may
use the list of Bentolino under the same Open Database License.`,
  `Maps
${'-'.repeat(60)}
Made with Natural Earth, https://www.naturalearthdata.com. In the public domain.`,
  `Words that Five Letters accepts
${'-'.repeat(60)}
Made from ENABLE, a word list compiled by Alan Beale and M. Cooper, who released it into the public
domain. The list stays free for everybody.`,
  `Words of Word Chain (SCOWL)\n${'-'.repeat(60)}\n${wordChainNotice}`,
  ...[...packages].sort(([first], [second]) => first.localeCompare(second)).map(noticeOf),
];

mkdirSync(OUTPUT, { recursive: true });
writeFileSync(join(OUTPUT, 'notices.txt'), `\uFEFF${notices.join('\n\n\n')}\n`);
writeFileSync(join(OUTPUT, 'countries.json'), readFileSync(join(GAME_DATA, 'countries.json')));
console.log(`third-party/notices.txt: ${packages.size} packages`);
