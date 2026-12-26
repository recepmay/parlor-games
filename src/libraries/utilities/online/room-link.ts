import type { RoomCode } from '@/types/room';

import { parseRoomCode } from './room-code';

const CODE_PARAMETER = 'code';
const GAME_PARAMETER = 'game';
const NETWORK_PARAMETER = 'network';

/**
 * The link that takes someone to the online room page with the room's code filled in. It is built
 * from the page the person is on, which is the room page itself.
 * `network=local` is carried along so that rooms tried between two tabs keep working.
 */
export function buildInviteLink(
  location: Pick<Location, 'origin' | 'pathname' | 'search'>,
  code: RoomCode
): string {
  const parameters = new URLSearchParams({ [CODE_PARAMETER]: code });
  const network = new URLSearchParams(location.search).get(NETWORK_PARAMETER);
  if (network) parameters.set(NETWORK_PARAMETER, network);

  return `${location.origin}${location.pathname}?${parameters.toString()}`;
}

/** Removes the room code from the address in the bar, without reloading the page or adding history. */
export function forgetInviteCode(): void {
  const address = new URL(window.location.href);
  if (!address.searchParams.has(CODE_PARAMETER)) return;
  address.searchParams.delete(CODE_PARAMETER);
  window.history.replaceState(window.history.state, '', address);
}

/** The address of the online room page for a game. Relative, so the site's base path is kept. */
export function onlineRoomHref(gameSlug?: string): string {
  return gameSlug ? `/room/?${GAME_PARAMETER}=${encodeURIComponent(gameSlug)}` : '/room/';
}

/** What a person typed or pasted to join a room: the code itself, or the whole invite link. */
export function parseInvite(input: string): null | RoomCode {
  const searchStart = input.indexOf('?');

  return searchStart === -1
    ? parseRoomCode(input)
    : readInviteCode(input.slice(searchStart).trim());
}

/** The room code in a page's address, or null when there is none or it is not a valid code. */
export function readInviteCode(search: string): null | RoomCode {
  const value = new URLSearchParams(search).get(CODE_PARAMETER);

  return value ? parseRoomCode(value) : null;
}

/** The game a person asked to play online, from the address of the page, or null when none. */
export function readRequestedGame(search: string): null | string {
  return new URLSearchParams(search).get(GAME_PARAMETER);
}
