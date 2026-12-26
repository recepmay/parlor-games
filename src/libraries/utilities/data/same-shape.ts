import { isObject } from './type-guards';

/**
 * Whether a value from storage is built like a sample: the same kinds of values in the same places.
 * Lists may be longer or shorter. Where the sample has null or an empty list there is nothing to
 * compare with, so everything that fits in such a place passes.
 */
export function hasSameShape<Sample>(sample: Sample, value: unknown): value is Sample {
  if (sample === null || sample === undefined) return true;
  // They do not survive being written down as JSON.
  if (sample instanceof Map || sample instanceof Set) return false;

  if (Array.isArray(sample)) {
    if (!Array.isArray(value)) return false;
    const example: unknown = sample.find((entry) => entry !== null);

    return value.every((entry) => entry === null || hasSameShape(example, entry));
  }

  if (isObject(sample)) {
    // Numbered by cell, for example: which numbers there are differs from one puzzle to the next.
    if (Object.keys(sample).length > 0 && Object.keys(sample).every((key) => /^\d+$/.test(key))) {
      return isObject(value) && hasSameShape(Object.values(sample), Object.values(value));
    }

    return (
      isObject(value) &&
      Object.entries(sample).every(
        ([key, entry]) => entry === undefined || (key in value && hasSameShape(entry, value[key]))
      )
    );
  }

  return value === null ? false : typeof value === typeof sample;
}
