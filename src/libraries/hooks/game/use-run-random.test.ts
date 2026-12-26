// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import { useRunRandom } from './use-run-random';

const firstNumbers = (seed: number | undefined) => {
  const random = renderHook(() => useRunRandom(seed)).result.current;

  return [random(), random(), random()];
};

it('gives everybody with the same seed the same numbers', () => {
  expect(firstNumbers(42)).toEqual(firstNumbers(42));
  expect(firstNumbers(42)).not.toEqual(firstNumbers(43));
});

it('gives every run its own numbers without a seed', () => {
  expect(firstNumbers(undefined)).not.toEqual(firstNumbers(undefined));
});
