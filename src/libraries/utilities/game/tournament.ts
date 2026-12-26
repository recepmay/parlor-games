import { type GameSlug, isGameSlug } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { shuffle } from '@/libraries/utilities/game/random';

export const TOURNAMENT_KEY = 'bentolino:tournament';
export const MIN_TOURNAMENT_PLAYERS = 3;
export const MAX_TOURNAMENT_PLAYERS = 8;

/** Board games for two with a clear winner, in which both people can play on one device. */
export const TOURNAMENT_GAME_SLUGS = [
  'four-in-a-row',
  'tic-tac-toe',
  'checkers',
  'reversi',
  'dots-and-boxes',
  'mancala',
  'five-in-a-row',
  'paper-soccer',
  'territory-capture',
  'nim',
] as const satisfies readonly GameSlug[];

/** One match of the bracket. A side is null as long as nobody has reached it. */
export interface BracketMatch {
  first: null | string;
  /** Nobody to play against in the first round: this person goes on without a match. */
  isBye: boolean;
  second: null | string;
  winner: null | string;
}

export interface MatchPlace {
  match: number;
  round: number;
}

export interface Tournament {
  /** By round, the final last. */
  rounds: readonly (readonly BracketMatch[])[];
  slug: TournamentGameSlug;
}

export type TournamentGameSlug = (typeof TOURNAMENT_GAME_SLUGS)[number];

const isTournamentGame = (slug: string): slug is TournamentGameSlug =>
  isGameSlug(slug) && (TOURNAMENT_GAME_SLUGS as readonly string[]).includes(slug);

const EMPTY_MATCH: BracketMatch = { first: null, isBye: false, second: null, winner: null };

/**
 * Draws the bracket. When the number of people is not 4 or 8, some go on without a match, and never
 * two of them against each other in the first round.
 */
export function createTournament(
  slug: TournamentGameSlug,
  names: readonly string[],
  random: () => number = Math.random
): Tournament {
  const drawn = shuffle(names, random);
  const matchCount = names.length <= 4 ? 2 : 4;

  const firstRound = Array.from({ length: matchCount }, (_, index): BracketMatch => {
    const second = drawn[matchCount + index] ?? null;

    return { ...EMPTY_MATCH, first: drawn[index] ?? null, isBye: second === null, second };
  });

  const laterRounds = matchCount === 4 ? [2, 1] : [1];
  let rounds: Tournament['rounds'] = [
    firstRound,
    ...laterRounds.map((count) => Array.from({ length: count }, () => EMPTY_MATCH)),
  ];

  firstRound.forEach(({ first, isBye }, match) => {
    if (isBye && first !== null) rounds = advance(rounds, { match, round: 0 }, first);
  });

  return { rounds, slug };
}

/** Puts the winner of a match in their place in the next round. */
function advance(
  rounds: readonly (readonly BracketMatch[])[],
  { match, round }: MatchPlace,
  winner: string
): readonly (readonly BracketMatch[])[] {
  return rounds.map((matches, roundIndex) =>
    matches.map((entry, matchIndex) => {
      if (roundIndex === round && matchIndex === match) return { ...entry, winner };

      if (roundIndex === round + 1 && matchIndex === Math.floor(match / 2)) {
        return match % 2 === 0 ? { ...entry, first: winner } : { ...entry, second: winner };
      }

      return entry;
    })
  );
}

export const winMatch = (
  tournament: Tournament,
  place: MatchPlace,
  winner: string
): Tournament => ({
  ...tournament,
  rounds: advance(tournament.rounds, place, winner),
});

/** The first match that can be played and was not yet. Null when there is a champion. */
export function nextMatch({ rounds }: Tournament): MatchPlace | null {
  for (const [round, matches] of rounds.entries()) {
    const match = matches.findIndex(
      ({ first, second, winner }) => first !== null && second !== null && winner === null
    );

    if (match >= 0) return { match, round };
  }

  return null;
}

export const championOf = ({ rounds }: Tournament): null | string =>
  rounds.at(-1)?.[0]?.winner ?? null;

const isName = (value: unknown): value is null | string => value === null || isText(value);

const isMatch = (value: unknown): value is BracketMatch =>
  isObject(value) &&
  isName(value.first) &&
  isName(value.second) &&
  isName(value.winner) &&
  typeof value.isBye === 'boolean';

/** Storage can hold anything, so the whole bracket is checked. */
export function parseTournament(text: string): null | Tournament {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isObject(parsed) || !isText(parsed.slug) || !isTournamentGame(parsed.slug)) return null;
    const { rounds, slug } = parsed;

    const sizes = Array.isArray(rounds)
      ? rounds.map((matches) =>
          Array.isArray(matches) && matches.every(isMatch) ? matches.length : 0
        )
      : [];

    return ['2,1', '4,2,1'].includes(sizes.join(','))
      ? { rounds: rounds as Tournament['rounds'], slug }
      : null;
  } catch {
    return null;
  }
}

export const readTournament = () => parseTournament(readStoredText(TOURNAMENT_KEY));

export const keepTournament = (tournament: null | Tournament) =>
  writeStoredText(TOURNAMENT_KEY, tournament ? JSON.stringify(tournament) : '');
