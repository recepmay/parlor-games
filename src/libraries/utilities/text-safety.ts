/**
 * Control characters, and the characters that reverse the direction of text, are never wanted in a
 * name or a chat line: they can hide text, or make one line look like it came from somebody else.
 */
const UNSAFE_CHARACTERS =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Removes the characters above and squeezes runs of spaces into one. */
export function stripUnsafeCharacters(text: string): string {
  return text.replaceAll(UNSAFE_CHARACTERS, '').replaceAll(/\s{2,}/g, ' ');
}
