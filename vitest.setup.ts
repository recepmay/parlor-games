import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import * as axeMatchers from 'vitest-axe/matchers';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

expect.extend(axeMatchers);

// jsdom has no layout, so it does not implement scrollIntoView.
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = () => undefined;

// A test that depends on luck fails once in a while, and then nobody can repeat it. So
// chance is the same every time. Set `TEST_SEED` to try the tests with other luck.
beforeEach(() => {
  Math.random = randomFromSeed(Number(process.env.TEST_SEED ?? 1));
});

afterEach(() => {
  cleanup();
  // A test that stopped the clock does not have to start it again for the next one.
  vi.useRealTimers();
});
