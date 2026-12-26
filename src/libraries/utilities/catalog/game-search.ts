import type { PlayMode } from '@/types/game';

/** Extra words that find a mode, besides its own name. Lowercase. */
const MODE_KEYWORDS: Record<PlayMode, string> = {
  cpu: 'computer bot ai opponent versus vs',
  local: 'two players 2 players multiplayer friend same screen',
  online: 'online multiplayer friends remote internet',
  party: 'party group multiplayer friends family',
  solo: 'solo single player alone',
};

export interface SearchableGame {
  /** The other name some games go by, already translated. */
  aka?: string;
  /** Already translated. */
  categoryLabel: string;
  modes: readonly PlayMode[];
  /** Already translated. */
  tagline: string;
  /** Already translated. */
  title: string;
}

/** Lowercase and without accents, so "cafe" finds "Café" and capitals never matter. */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .toLowerCase();
}

/**
 * Whether a game fits what somebody typed. Every word they typed has to appear somewhere in the
 * game's name, other name, tagline, category or modes (with common synonyms such as "multiplayer").
 */
export function matchesSearch(game: SearchableGame, query: string): boolean {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  const haystack = foldText(
    [
      game.title,
      game.aka ?? '',
      game.tagline,
      game.categoryLabel,
      ...game.modes.map((mode) => MODE_KEYWORDS[mode]),
    ].join(' ')
  );

  return words.every((word) => haystack.includes(word));
}

/** 0 is best: the name starts with it, then a word of the name does, and then everything else. */
function placeOf({ aka = '', title }: SearchableGame, query: string): number {
  const text = foldText(query).trim();
  const names = [title, aka].map(foldText);
  if (names.some((name) => name.startsWith(text))) return 0;
  if (names.some((name) => name.includes(` ${text}`))) return 1;

  return names.some((name) => name.includes(text)) ? 2 : 3;
}

/** The games that fit what somebody typed, those with the words in their name first. */
export const findGames = <Game extends SearchableGame>(
  games: readonly Game[],
  query: string
): Game[] =>
  games
    .filter((game) => matchesSearch(game, query))
    .toSorted((first, second) => placeOf(first, query) - placeOf(second, query));
