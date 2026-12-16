import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';
import * as axeMatchers from 'vitest-axe/matchers';

expect.extend(axeMatchers);

// jsdom has no layout, so it does not implement scrollIntoView.
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = () => undefined;

afterEach(() => {
  cleanup();
});
