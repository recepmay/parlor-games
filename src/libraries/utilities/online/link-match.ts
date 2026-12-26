import { type GameSlug } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject, isText } from '@/libraries/utilities/data/type-guards';

import { cleanName } from './room-protocol';

/**
 * A match between two people who do not have to be there at the same time. All moves so far are in
 * the link that goes back and forth, so no server is needed and nobody has to wait.
 */
export interface LinkMatch {
  /** The same on both devices, so that a new link is recognised as the next step of a match. */
  id: string;
  moves: readonly LinkMove[];
  /** By seat. The second one is empty until that person has typed it. */
  names: readonly [string, string];
  slug: LinkGameSlug;
}

export interface LinkMove {
  payload: Readonly<Record<string, number>>;
  seat: SeatNumber;
}

/** A match as it is kept on a device: with the side that is played there. */
export interface OwnLinkMatch extends LinkMatch {
  /** Whether it is the turn of the person on this device, as the game itself said last. */
  hasTurn: boolean;
  isOver: boolean;
  seat: SeatNumber;
}

export type SeatNumber = 1 | 2;

/**
 * The games that can be played by link, with the numbers each of their moves is made of. A game
 * with something to hide, such as a fleet, cannot: everything in a link can be read.
 */
const MOVE_FIELDS = {
  checkers: ['from', 'to'],
  'dots-and-boxes': ['index'],
  'five-in-a-row': ['index'],
  'four-in-a-row': ['column'],
  mancala: ['index'],
  nim: ['count', 'pileIndex'],
  'paper-soccer': ['column', 'row'],
  reversi: ['index'],
  'territory-capture': ['index'],
} as const satisfies Partial<Record<GameSlug, readonly string[]>>;

export type LinkGameSlug = keyof typeof MOVE_FIELDS;

export const LINK_GAME_SLUGS = Object.keys(MOVE_FIELDS) as readonly LinkGameSlug[];

export const LINK_MATCHES_KEY = 'bentolino:link-matches';

const PATH = 'turns/';
const MAX_KEPT_MATCHES = 20;
/** Far more than any of these games takes. */
const MAX_MOVES = 400;
const ID_PATTERN = /^[a-z0-9]{6,12}$/;
const MOVE_PATTERN = /^[12](\.-?\d{1,3})+$/;

export const isLinkGame = (slug: string): slug is LinkGameSlug => slug in MOVE_FIELDS;

export const createMatchId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => (byte % 36).toString(36)).join(
    ''
  );

/** One move in a few characters, such as `1.12.20`: the seat, and then the numbers of the move. */
const writeMove = (slug: LinkGameSlug, { payload, seat }: LinkMove): string =>
  [seat, ...MOVE_FIELDS[slug].map((field) => payload[field] ?? 0)].join('.');

function readMove(slug: LinkGameSlug, text: string): LinkMove | null {
  const fields = MOVE_FIELDS[slug];
  if (!MOVE_PATTERN.test(text)) return null;
  const [seat, ...numbers] = text.split('.').map(Number);
  if (numbers.length !== fields.length) return null;

  return {
    payload: Object.fromEntries(fields.map((field, index) => [field, numbers[index] ?? 0])),
    seat: seat === 1 ? 1 : 2,
  };
}

const writeMoves = ({ moves, slug }: LinkMatch): string =>
  moves.map((move) => writeMove(slug, move)).join('_');

/** The path of a match, for the other person. It says which seat is theirs. */
export function linkMatchPath(match: LinkMatch, seat: SeatNumber): string {
  const query = new URLSearchParams({
    game: match.slug,
    id: match.id,
    moves: writeMoves(match),
    seat: String(seat),
  });

  match.names.forEach((name, index) => {
    if (name) query.set(`name${index + 1}`, name);
  });

  return `${PATH}?${query.toString()}`;
}

/** The matches of this device, the one played last first. */
export function parseLinkMatches(text: string): readonly OwnLinkMatch[] {
  let parsed: unknown = [];

  try {
    parsed = JSON.parse(text);
  } catch {
    // Nothing was kept yet.
  }

  if (!Array.isArray(parsed)) return [];

  return parsed.flatMap((entry: unknown) => {
    if (!isObject(entry) || !isText(entry.link)) return [];
    const read = readLinkMatch(entry.link.slice(entry.link.indexOf('?')));

    return read
      ? [
          {
            ...read.match,
            hasTurn: entry.hasTurn === true,
            isOver: entry.isOver === true,
            seat: read.seat,
          },
        ]
      : [];
  });
}

/** Reads the address of a match. Anybody can write one, so everything in it is checked. */
export function readLinkMatch(search: string): null | { match: LinkMatch; seat: SeatNumber } {
  const query = new URLSearchParams(search);
  const slug = query.get('game') ?? '';
  const id = query.get('id') ?? '';
  if (!isLinkGame(slug) || !ID_PATTERN.test(id)) return null;
  const moves = readMoves(slug, query.get('moves') ?? '');
  if (!moves) return null;

  return {
    match: {
      id,
      moves,
      names: [cleanName(query.get('name1') ?? ''), cleanName(query.get('name2') ?? '')],
      slug,
    },
    seat: query.get('seat') === '1' ? 1 : 2,
  };
}

function readMoves(slug: LinkGameSlug, text: string): null | readonly LinkMove[] {
  if (text === '') return [];
  const moves = text.split('_').map((move) => readMove(slug, move));

  return moves.length <= MAX_MOVES && moves.every((move) => move !== null) ? moves : null;
}

const writeLinkMatches = (matches: readonly OwnLinkMatch[]) =>
  writeStoredText(
    LINK_MATCHES_KEY,
    JSON.stringify(
      matches.slice(0, MAX_KEPT_MATCHES).map((match) => ({
        hasTurn: match.hasTurn,
        isOver: match.isOver,
        link: linkMatchPath(match, match.seat),
      }))
    )
  );

export function keepLinkMatch(match: OwnLinkMatch) {
  const others = parseLinkMatches(readStoredText(LINK_MATCHES_KEY)).filter(
    ({ id }) => id !== match.id
  );

  writeLinkMatches([match, ...others]);
}

export const forgetLinkMatch = (id: string) =>
  writeLinkMatches(
    parseLinkMatches(readStoredText(LINK_MATCHES_KEY)).filter((match) => match.id !== id)
  );

/**
 * The match as this device should show it. A device keeps the side it started with, whoever a link
 * was meant for, and an old link never undoes moves that were made since.
 */
export function joinLinkMatch(
  { match, seat }: { match: LinkMatch; seat: SeatNumber },
  known: readonly OwnLinkMatch[]
): OwnLinkMatch {
  const own = known.find(({ id, slug }) => id === match.id && slug === match.slug);
  if (!own) return { ...match, hasTurn: true, isOver: false, seat };
  const newest = match.moves.length > own.moves.length ? match : own;

  return {
    ...newest,
    hasTurn: newest === own ? own.hasTurn : true,
    isOver: own.isOver && newest === own,
    names: [own.names[0] || match.names[0], own.names[1] || match.names[1]],
    seat: own.seat,
  };
}

/** Whether the last move was made here, so that there is something to send. */
export const hasMoveToSend = ({ moves, seat }: OwnLinkMatch): boolean =>
  moves.at(-1)?.seat === seat;
