/** Too short to say that it is a word of somebody. */
const SHORTEST_WORD = 3;
/** What has to be left when everything that is easy to guess is taken out. */
const NEEDED_SURPRISE = 5;
const NEEDED_DIFFERENT_SIGNS = 5;
const SHORTEST_RUN = 4;

const RUNS = [
  'abcdefghijklmnopqrstuvwxyz',
  '01234567890',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
].flatMap((run) => [run, [...run].toReversed().join('')]);

/** The words that people choose most, and the name of the site. */
const COMMON_WORDS = [
  'admin',
  'baseball',
  'bentolino',
  'computer',
  'dragon',
  'football',
  'games',
  'iloveyou',
  'letmein',
  'login',
  'master',
  'monkey',
  'password',
  'princess',
  'secret',
  'sunshine',
  'superman',
  'welcome',
  'whatever',
];

/**
 * Whether somebody would soon guess this password. A first look only, without asking anybody: the
 * account service can also compare it with passwords that were stolen elsewhere.
 */
export function isEasyToGuess(password: string, about: readonly string[] = []): boolean {
  const plain = password.toLowerCase();
  if (new Set(plain).size < NEEDED_DIFFERENT_SIGNS) return true;

  const known = about
    .flatMap((text) => text.toLowerCase().split(/[\s@.+_-]+/))
    .filter((word) => word.length >= SHORTEST_WORD);

  const rest = [...known, ...COMMON_WORDS]
    .toSorted((first, second) => second.length - first.length)
    .reduce((text, word) => text.replaceAll(word, ''), plain);

  return withoutRuns(rest).length < NEEDED_SURPRISE;
}

/** Takes out pieces such as `1234` and `qwerty`, the longest first. */
function withoutRuns(text: string): string {
  for (let start = 0; start <= text.length - SHORTEST_RUN; start += 1) {
    for (let end = text.length; end >= start + SHORTEST_RUN; end -= 1) {
      const piece = text.slice(start, end);
      if (RUNS.some((run) => run.includes(piece)))
        return withoutRuns(text.slice(0, start) + text.slice(end));
    }
  }

  return text;
}
