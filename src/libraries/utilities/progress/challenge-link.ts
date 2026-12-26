import { isLevel, type Level, type Outcome } from '@/types/game';

import { DAILY_GAME_SLUGS } from './daily-challenge';

const CHALLENGE_PATH = '/challenge/';
const LARGEST_SEED = 0xffffffff;
const LARGEST_SCORE = 9_999_999;

/** Everything a friend needs to play the very same run: it all fits in a link, so no server is needed. */
export interface Challenge {
  level: Level;
  /** The score to beat. */
  score: number;
  seed: number;
  slug: ChallengeSlug;
}

/** The games that repeat a course exactly and are played for a score. */
export type ChallengeSlug = (typeof DAILY_GAME_SLUGS)[number];

export const canBeChallenge = (slug: string): slug is ChallengeSlug =>
  (DAILY_GAME_SLUGS as readonly string[]).includes(slug);

export function challengeHref({ level, score, seed, slug }: Challenge): string {
  const query = new URLSearchParams({
    game: slug,
    level,
    score: String(score),
    seed: String(seed),
  });

  return `${CHALLENGE_PATH}?${query.toString()}`;
}

/** Reads the address of a challenge. Anybody can write one, so everything in it is checked. */
export function readChallenge(search: string): Challenge | null {
  const query = new URLSearchParams(search);
  const slug = query.get('game') ?? '';
  const level = query.get('level') ?? '';
  const seed = readWholeNumber(query.get('seed'), LARGEST_SEED);
  const score = readWholeNumber(query.get('score'), LARGEST_SCORE);
  if (!canBeChallenge(slug) || !isLevel(level) || seed === null || score === null) return null;

  return { level, score, seed, slug };
}

/** A score has to be better, not equal, to beat a challenge. */
export const judgeChallenge = (score: number, scoreToBeat: number): Outcome =>
  score > scoreToBeat ? 'win' : score === scoreToBeat ? 'draw' : 'lose';

function readWholeNumber(text: null | string, largest: number): null | number {
  if (text === null || !/^\d+$/.test(text)) return null;
  const value = Number(text);

  return value <= largest ? value : null;
}
