// Generates static data files that are too large or too derived to hand-write.
// Run with: npm run generate:data
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// --- Five-letter words -------------------------------------------------------
const dictionary = require('an-array-of-english-words');
const fives = new Set(dictionary.filter((w) => /^[a-z]{5}$/.test(w)));
const curated = [...new Set(readFileSync(new URL('./common-five-letter-words.txt', import.meta.url), 'utf8').split(/\s+/).filter(Boolean))];
const invalid = curated.filter((w) => !fives.has(w) || w.length !== 5);
if (invalid.length) console.warn('Dropping answers not found in the dictionary:', invalid.join(', '));
const answers = curated.filter((w) => !invalid.includes(w)).sort();
const guesses = [...new Set([...fives, ...answers])].sort();
writeFileSync(new URL('../src/libraries/constants/five-letter-words.json', import.meta.url), JSON.stringify({ answers, guesses }));
console.log(`five-letter-words.json: ${answers.length} answers, ${guesses.length} valid guesses`);

// --- Turkey provinces --------------------------------------------------------
const { cities } = require('turkey-map-react/data');
const pairs = /(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g;
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
const provinces = cities.map((c) => {
  if (/[^0-9.,\s-]/.test(c.path.replace(/[MCLZz]/g, ''))) throw new Error(`Unexpected path command in ${c.name}`);
  for (const m of c.path.matchAll(pairs)) {
    const x = Number(m[1]), y = Number(m[2]);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { id: c.id, plate: c.plateNumber, name: c.name, path: c.path };
}).sort((a, b) => a.plate - b.plate);
const pad = 6;
const viewBox = [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2].map((n) => Math.round(n * 10) / 10);
writeFileSync(new URL('../src/libraries/constants/turkey-provinces.json', import.meta.url), JSON.stringify({ viewBox, provinces }));
console.log(`turkey-provinces.json: ${provinces.length} provinces, viewBox ${viewBox.join(' ')}`);
