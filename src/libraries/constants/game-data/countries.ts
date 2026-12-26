import type { Difficulty, Level } from '@/types/game';

import { toDifficulty } from '@/libraries/constants/level-games';

import countries from './countries.json';

export interface Country {
  /** km² */
  area: number;
  borderCount: number;
  capital: string;
  /** ISO 3166-1 alpha-2, e.g. "FR". Also the key of its flag component. */
  code: string;
  lat: number;
  lng: number;
  name: string;
  /** ISO 3166-1 numeric, e.g. "250". Joins with the world-atlas map data. */
  numeric: string;
  region: Region;
  tier: Tier;
}

export type Region = 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';

/** How well known a country is to a general audience, from the ones everybody can place to the tiny ones. */
export type Tier = Level;

/**
 * Five tiers of how well a country is known. Very easy: the ones nearly everybody can place on a map.
 * Easy: the rest of the well known countries. Hard: countries that take real geography knowledge.
 * Very hard: the tiny and remote states. Every other country is medium: Slovakia, Peru, Colombia, Belize, Kosovo...
 * Keyed by ISO 3166-1 alpha-2 so the lists survive a rename in the upstream dataset.
 */
const VERY_EASY_CODES = new Set('US GB FR DE IT ES CN JP IN BR RU CA AU EG MX'.split(' '));

const EASY_CODES = new Set(
  'PT NL BE CH AT SE NO DK FI IE GR TR UA PL KR TH VN ID NZ AR CL ZA NG KE MA SA AE IL IR IQ CU'.split(
    ' '
  )
);

const VERY_HARD_CODES = new Set(
  'TV NR KI MH FM PW WS TO SB ST KM SC KN LC VC GD DM AG VU LI SM AD MC MV BN TL'.split(' ')
);

const HARD_CODES = new Set(
  (
    'FJ NE PG SR CF TD GW GQ CV DJ ER SS BI LS SZ BF TG BJ SL LR GM GN MR GA CG MW ' +
    'BT TJ TM KG BH MD MK BB GY ML'
  ).split(' ')
);

const tierOfCode = (code: string): Tier =>
  VERY_EASY_CODES.has(code)
    ? 'veryEasy'
    : EASY_CODES.has(code)
      ? 'easy'
      : VERY_HARD_CODES.has(code)
        ? 'veryHard'
        : HARD_CODES.has(code)
          ? 'hard'
          : 'medium';

/** The countries the games can use. The file is written by `npm run generate:data`. */
export const COUNTRIES: readonly Country[] = countries.map((country) => ({
  ...country,
  region: country.region as Region,
  tier: tierOfCode(country.code),
}));

/** The countries a three-level game draws from: easy = the famous ones, hard = the obscure ones. */
export const countriesFor = (level: Difficulty): Country[] =>
  COUNTRIES.filter((country) => toDifficulty(country.tier) === level);

/** The countries of one of the five tiers, for the games with five levels. */
export const countriesOfLevel = (level: Level): Country[] =>
  COUNTRIES.filter((country) => country.tier === level);

export const tierOf = (code: string): Tier | undefined =>
  COUNTRIES.find((country) => country.code === code)?.tier;
