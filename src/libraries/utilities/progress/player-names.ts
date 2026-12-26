import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { MAX_PARTY_PLAYERS } from '@/libraries/utilities/game/roster';

export const PLAYER_NAMES_KEY = 'bentolino:player-names';
export const PLAYER_NAME_MAX_LENGTH = 16;

/** Storage can hold anything, so every name is checked. */
export function parsePlayerNames(text: string): string[] {
  try {
    const parsed: unknown = text ? JSON.parse(text) : [];

    return Array.isArray(parsed)
      ? parsed.slice(0, MAX_PARTY_PLAYERS).map((name) => (typeof name === 'string' ? name : ''))
      : [];
  } catch {
    return [];
  }
}

export function writePlayerName(position: number, name: string) {
  const names = parsePlayerNames(readStoredText(PLAYER_NAMES_KEY));
  const next = Array.from({ length: MAX_PARTY_PLAYERS }, (_, index) => names[index] ?? '');
  next[position] = name.slice(0, PLAYER_NAME_MAX_LENGTH);
  writeStoredText(PLAYER_NAMES_KEY, JSON.stringify(next));
}

/** The first seat is always for the person whose device it is. */
export const writeOwnName = (name: string) => writePlayerName(0, name);
