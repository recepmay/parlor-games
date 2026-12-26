import { type GameMeta, GAMES } from '@/libraries/constants/games';
import { MAX_PARTY_PLAYERS } from '@/libraries/utilities/game/roster';

/** How many people a room holds. */
export const ROOM_CAPACITY = MAX_PARTY_PLAYERS;

/** How many people can play a game at once. */
export interface SeatRange {
  maxSeats: number;
  minSeats: number;
}

/** The games that can be played in a room. */
export const ONLINE_GAMES: readonly GameMeta[] = GAMES.filter((game) =>
  game.modes.includes('online')
);

export function fitsPlayerCount(game: GameMeta, playerCount: number): boolean {
  const { maxSeats, minSeats } = seatRangeOf(game);

  return playerCount >= minSeats && playerCount <= maxSeats;
}

/** Games in which each side has a secret, so that somebody who looks on could give it away. */
const SECRET_GAMES: readonly string[] = ['sea-battle', 'rock-paper-scissors'];

/** Whether others can look on. Score games are played by everybody at once, each on their own board. */
export function canBeWatched(game: GameMeta): boolean {
  return game.scoreRanking === undefined && !SECRET_GAMES.includes(game.slug);
}

/** A game for two, chosen at random. `random` returns a number from 0 up to but not including 1. */
export function pickRandomOnlineGame(random: () => number = Math.random): GameMeta | undefined {
  const candidates = ONLINE_GAMES.filter((game) => fitsPlayerCount(game, 2));

  return candidates[Math.floor(random() * candidates.length)];
}

/**
 * Score games are played by everybody at once, so any number can join. Turn games are between two
 * people.
 */
export function seatRangeOf(game: GameMeta): SeatRange {
  return game.scoreRanking
    ? { maxSeats: game.maxPlayers ?? ROOM_CAPACITY, minSeats: 2 }
    : { maxSeats: 2, minSeats: 2 };
}
