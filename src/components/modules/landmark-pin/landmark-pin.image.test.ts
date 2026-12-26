// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { creditFrom, fetchLandmarkPicture, pictureFrom } from './landmark-pin.image';

const FREE_THUMBNAIL =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Big_%26_old.jpg/320px-Big_%26_old.jpg';

const factsOf = (facts: Record<string, unknown>) => ({
  query: { pages: { '-1': { imageinfo: [{ extmetadata: facts }] } } },
});

describe('pictureFrom', () => {
  it('widens a thumbnail of Wikimedia Commons', () => {
    expect(pictureFrom({ thumbnail: { source: FREE_THUMBNAIL } })).toBe(
      FREE_THUMBNAIL.replace('320px', '960px')
    );
  });

  it('refuses a picture that only Wikipedia itself may show', () => {
    const source = 'https://upload.wikimedia.org/wikipedia/en/thumb/a/ab/X.jpg/320px-X.jpg';

    expect(pictureFrom({ thumbnail: { source } })).toBeNull();
  });

  it('rejects anything that is not a Wikimedia picture', () => {
    expect(pictureFrom(null)).toBeNull();
    expect(pictureFrom({})).toBeNull();
    expect(pictureFrom({ thumbnail: { source: 'https://evil.example/x.jpg' } })).toBeNull();
    expect(pictureFrom({ thumbnail: { source: 42 } })).toBeNull();
  });
});

describe('creditFrom', () => {
  it('takes the words of the maker and leaves the markup', () => {
    const facts = factsOf({
      Artist: { value: '<a href="//example.org">Ada\n <b>Example</b></a>' },
      LicenseShortName: { value: 'CC BY-SA 4.0' },
    });

    expect(creditFrom(facts)).toEqual({ licence: 'CC BY-SA 4.0', maker: 'Ada Example' });
  });

  it('is empty when the maker or the licence is missing', () => {
    expect(creditFrom(null)).toBeNull();
    expect(creditFrom({ query: { pages: {} } })).toBeNull();
    expect(creditFrom(factsOf({ Artist: { value: 'Ada' } }))).toBeNull();
  });
});

describe('fetchLandmarkPicture', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('leads to the page about the picture, even when its maker is not known', async () => {
    vi.stubGlobal('fetch', async (address: string) =>
      address.includes('/summary/')
        ? Response.json({ thumbnail: { source: FREE_THUMBNAIL } })
        : new Response(null, { status: 500 })
    );

    expect(await fetchLandmarkPicture('Big & old', new AbortController().signal)).toEqual({
      credit: null,
      filePage: 'https://commons.wikimedia.org/wiki/File:Big_%26_old.jpg',
      source: FREE_THUMBNAIL.replace('320px', '960px'),
    });
  });
});
