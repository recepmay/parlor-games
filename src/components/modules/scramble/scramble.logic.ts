import { shuffle } from '@/libraries/utilities/game/random';

/** Shuffles a word's letters so the result is never the word itself (when that is possible). */
export function scrambleWord(word: string): string {
  const letters = [...word];
  if (new Set(letters).size < 2) return word;
  let scrambled = shuffle(letters).join('');
  while (scrambled === word) scrambled = shuffle(letters).join('');

  return scrambled;
}
