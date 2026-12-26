import type { RoomCode } from '@/types/room';

import type { GameChoice } from './room-session';

import { ONLINE_GAMES, pickRandomOnlineGame, seatRangeOf } from './online-games';
import { ROOM_CODE_ALPHABET } from './room-code';

/**
 * Finding an opponent without a server. Everybody who is looking shares one queue: a row of waiting
 * places with codes that anybody can work out. A person who arrives looks along the row for somebody
 * who wants the same game, or any game, and takes a free place if there is nobody.
 *
 * Only people whose wishes differ can wait at the same time, and a place is given up as soon as its
 * match begins, so the row never needs more places than there are games.
 */
export const QUEUE_PLACES = 32;

/** Marks a queue code. Changing it keeps people on an older version of the site apart. */
const QUEUE_PREFIX = 'QPAR';

/**
 * The game two people should play, from what each of them wants (null means any game). Null when
 * they want different games. A wish comes from another device, so an unknown game fits nobody.
 */
export function agreeOnGame(
  firstWish: null | string,
  secondWish: null | string,
  random: () => number = Math.random
): GameChoice | null {
  if (firstWish !== null && secondWish !== null && firstWish !== secondWish) return null;
  const wish = firstWish ?? secondWish;

  const game =
    wish === null
      ? pickRandomOnlineGame(random)
      : ONLINE_GAMES.find((candidate) => candidate.slug === wish);

  return game ? { difficulty: 'medium', gameSlug: game.slug, ...seatRangeOf(game) } : null;
}

/** The code of one waiting place. It has the same shape as an invite code. */
export function queueCodeFor(place: number): RoomCode {
  const firstLetter = ROOM_CODE_ALPHABET[Math.floor(place / ROOM_CODE_ALPHABET.length)];
  const secondLetter = ROOM_CODE_ALPHABET[place % ROOM_CODE_ALPHABET.length];

  return `${QUEUE_PREFIX}${firstLetter}${secondLetter}`;
}
