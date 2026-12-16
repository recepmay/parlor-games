import worldCountries from 'world-countries';

import type { Difficulty } from '@/types/game';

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

/** How well known a country is to a general audience. Games map this onto their easy / medium / hard levels. */
export type Tier = Difficulty;

const REGIONS: readonly string[] = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

/**
 * Countries nearly everyone can place on a map (easy), and the ones that take real geography
 * knowledge (hard). Every other country is medium: Slovakia, Peru, Colombia, Belize, Kosovo...
 * Keyed by ISO 3166-1 alpha-2 so the lists survive a rename in the upstream dataset.
 */
const EASY_CODES = new Set(
  'US GB FR DE IT ES PT NL BE CH AT SE NO DK FI IE GR TR RU UA PL CN JP KR IN TH VN ID AU NZ CA MX BR AR CL EG ZA NG KE MA SA AE IL IR IQ CU'.split(
    ' '
  )
);
const HARD_CODES = new Set(
  (
    'VU FJ NE PG SR TV NR KI MH FM PW WS TO SB CF TD GW GQ ST CV KM SC DJ ER SS BI LS SZ BF TG BJ SL LR GM GN MR GA CG MW ' +
    'BT BN TL MV TJ TM KG BH LI SM AD MC MD MK KN LC VC GD DM AG BB GY ML'
  ).split(' ')
);

const tierOfCode = (code: string): Tier =>
  EASY_CODES.has(code) ? 'easy' : HARD_CODES.has(code) ? 'hard' : 'medium';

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

/** The countries a level draws its questions from: easy = the famous ones, hard = the obscure ones. */
export const countriesFor = (level: Difficulty): Country[] =>
  COUNTRIES.filter((country) => country.tier === level);

export const tierOf = (code: string): Tier | undefined =>
  COUNTRIES.find((country) => country.code === code)?.tier;
