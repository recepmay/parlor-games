// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { keepReturnPlace, noticePlace, readReturnPlace } from './return-place';

const visit = (address: string) => {
  window.history.replaceState(null, '', address);
  noticePlace();
};

beforeEach(() => sessionStorage.clear());

describe('where somebody goes after signing in', () => {
  it('is the profile when they came from nowhere', () => {
    visit('/profile/');
    keepReturnPlace();
    expect(readReturnPlace()).toBe('/profile/');
  });

  it('is the page they came from', () => {
    visit('/room/?game=nim');
    visit('/sign-in/');
    visit('/sign-up/');
    keepReturnPlace();
    expect(readReturnPlace()).toBe('/room/?game=nim');
    // Once they are somewhere else, it is of no use any more.
    visit('/daily/');
    expect(readReturnPlace()).toBe('/profile/');
  });

  it.each(['https://example.com/', '//example.com/', '/\\example.com', 'javascript:alert(1)'])(
    'is never %s',
    (address) => {
      sessionStorage.setItem('bentolino-return', address);
      expect(readReturnPlace()).toBe('/profile/');
    }
  );
});
