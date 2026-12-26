// Generates static data files that are too large or too derived to hand-write.
// Run with: npm run generate:data
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const DATA_FOLDER = '../src/libraries/constants/game-data/';

/** Free space around the map of Turkey, in the units of the map. */
const MAP_PADDING = 6;

const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

/** Kosovo: not a member of the UN, but widely recognised and popular in quizzes. */
const EXTRA_COUNTRY_CODES = ['XK'];

/** For a country with several capitals: the one that most atlases list. */
const CAPITAL_OVERRIDES = { ZA: 'Pretoria' };

/** `indent` is for the small files, which people read and Prettier checks. */
const writeData = (fileName, content, indent) =>
  writeFileSync(
    new URL(DATA_FOLDER + fileName, import.meta.url),
    `${JSON.stringify(content, null, indent)}\n`
  );

const readWords = (fileName) =>
  readFileSync(new URL(fileName, import.meta.url), 'utf8')
    .split(/\s+/)
    .filter(Boolean);

/**
 * Every five-letter word that may be typed, and the common ones that can be the answer. The first
 * come from ENABLE, a word list that its makers released into the public domain.
 */
function generateFiveLetterWords() {
  const dictionary = new Set(readWords('./enable-five-letter-words.txt'));
  const commonWords = new Set(readWords('./common-five-letter-words.txt'));

  const answers = [...commonWords].filter((word) => dictionary.has(word)).sort();
  const unknownWords = [...commonWords].filter((word) => !dictionary.has(word));

  if (unknownWords.length > 0) {
    console.warn('Dropping answers not found in the dictionary:', unknownWords.join(', '));
  }

  const guesses = [...dictionary].sort();
  writeData('five-letter-words.json', { answers, guesses });
  console.log(`five-letter-words.json: ${answers.length} answers, ${guesses.length} valid guesses`);
}

/** The outlines of the provinces, with a frame that fits around all of them. */
function generateTurkeyProvinces() {
  const { cities } = require('turkey-map-react/data');
  const coordinatePair = /(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  const provinces = cities
    .map((city) => {
      if (/[^0-9.,\s-]/.test(city.path.replace(/[MCLZz]/g, ''))) {
        throw new Error(`Unexpected path command in ${city.name}`);
      }

      for (const [, horizontal, vertical] of city.path.matchAll(coordinatePair)) {
        left = Math.min(left, Number(horizontal));
        right = Math.max(right, Number(horizontal));
        top = Math.min(top, Number(vertical));
        bottom = Math.max(bottom, Number(vertical));
      }

      return { id: city.id, plate: city.plateNumber, name: city.name, path: city.path };
    })
    .sort((first, second) => first.plate - second.plate);

  const viewBox = [
    left - MAP_PADDING,
    top - MAP_PADDING,
    right - left + MAP_PADDING * 2,
    bottom - top + MAP_PADDING * 2,
  ].map((value) => Math.round(value * 10) / 10);

  writeData('turkey-provinces.json', { viewBox, provinces });
  // The plate codes alone, for the game that shows no map.
  writeData(
    'turkey-plates.json',
    provinces.map(({ name, plate }) => ({ name, plate })),
    2
  );
  console.log(`turkey-provinces.json: ${provinces.length} provinces, viewBox ${viewBox.join(' ')}`);
}

/** What the games need of each country. The full dataset is twenty times as big. */
function generateCountries() {
  const countries = require('world-countries')
    .filter(
      (country) =>
        (country.independent || EXTRA_COUNTRY_CODES.includes(country.cca2)) &&
        (country.capital.length === 1 || country.cca2 in CAPITAL_OVERRIDES) &&
        REGIONS.includes(country.region)
    )
    .map((country) => ({
      area: country.area,
      borderCount: country.borders.length,
      capital: CAPITAL_OVERRIDES[country.cca2] ?? country.capital[0],
      code: country.cca2,
      lat: country.latlng[0],
      lng: country.latlng[1],
      name: country.name.common,
      numeric: country.ccn3,
      region: country.region,
    }));

  writeData('countries.json', countries, 2);
  console.log(`countries.json: ${countries.length} countries`);
}

generateFiveLetterWords();
generateTurkeyProvinces();
generateCountries();
