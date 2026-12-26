import { shuffle } from './random';

/**
 * Builds a shuffled set of answer options containing `correct` plus distractors
 * from `pool`. Distractors with the same label as another option are skipped,
 * and those matching `prefer` (e.g. same region) are used first so wrong answers stay plausible.
 */
export function buildOptions<T>(
  correct: T,
  pool: readonly T[],
  label: (item: T) => string,
  count = 4,
  prefer?: (item: T) => boolean
): T[] {
  const taken = new Set([label(correct)]);
  const candidates = shuffle(pool.filter((item) => label(item) !== label(correct)));

  const ordered = prefer
    ? [...candidates.filter(prefer), ...candidates.filter((item) => !prefer(item))]
    : candidates;

  const options = [correct];

  for (const item of ordered) {
    if (options.length >= count) break;
    const key = label(item);
    if (taken.has(key)) continue;
    taken.add(key);
    options.push(item);
  }

  return shuffle(options);
}
