// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { focusOnMount } from './focus';

describe('focusOnMount', () => {
  it('focuses the element it is given', () => {
    const button = document.createElement('button');
    document.body.append(button);

    focusOnMount(button);

    expect(document.activeElement).toBe(button);
  });

  it('ignores the call made when the element unmounts', () => {
    expect(() => focusOnMount(null)).not.toThrow();
  });
});
