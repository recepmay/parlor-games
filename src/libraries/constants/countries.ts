import worldCountries from 'world-countries';

import type { Difficulty, Level } from '@/types/game';

import { toDifficulty } from '@/libraries/constants/level-games';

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

const REGIONS: readonly string[] = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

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

/**
 * Countries the games can use: every UN member state, plus Kosovo (widely recognised and popular in quizzes).
 * Countries with several capitals use the one most atlases list (South Africa: Pretoria).
 */
const CAPITAL_OVERRIDES: Record<string, string> = { ZA: 'Pretoria' };
const EXTRA_CODES = new Set(['XK']);

export const COUNTRIES: readonly Country[] = worldCountries
  .filter(
    (country) =>
      (country.independent || EXTRA_CODES.has(country.cca2)) &&
      (country.capital.length === 1 || country.cca2 in CAPITAL_OVERRIDES) &&
      REGIONS.includes(country.region)
  )
  .map((country) => ({
    area: country.area,
    borderCount: country.borders.length,
    capital: CAPITAL_OVERRIDES[country.cca2] ?? (country.capital[0] as string),
    code: country.cca2,
    lat: country.latlng[0] as number,
    lng: country.latlng[1] as number,
    name: country.name.common,
    numeric: country.ccn3,
    region: country.region as Region,
    tier: tierOfCode(country.cca2),
  }));

export const countriesIn = (region: Region): Country[] =>
  COUNTRIES.filter((country) => country.region === region);

/** The countries a three-level game draws from: easy = the famous ones, hard = the obscure ones. */
export const countriesFor = (level: Difficulty): Country[] =>
  COUNTRIES.filter((country) => toDifficulty(country.tier) === level);

/** The countries of one of the five tiers, for the games with five levels. */
export const countriesOfLevel = (level: Level): Country[] =>
  COUNTRIES.filter((country) => country.tier === level);

export const tierOf = (code: string): Tier | undefined =>
  COUNTRIES.find((country) => country.code === code)?.tier;
