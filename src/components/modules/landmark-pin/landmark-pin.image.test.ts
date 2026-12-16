import { describe, expect, it } from 'vitest';

import { pictureFrom } from './landmark-pin.image';

describe('pictureFrom', () => {
  it('widens a Wikimedia thumbnail', () => {
    expect(
      pictureFrom({
        thumbnail: {
          source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/320px-X.jpg',
        },
      })
    ).toBe('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg');
  });

  it('rejects anything that is not a Wikimedia picture', () => {
    expect(pictureFrom(null)).toBeNull();
    expect(pictureFrom({})).toBeNull();
    expect(pictureFrom({ thumbnail: { source: 'https://evil.example/x.jpg' } })).toBeNull();
    expect(pictureFrom({ thumbnail: { source: 42 } })).toBeNull();
  });
});
