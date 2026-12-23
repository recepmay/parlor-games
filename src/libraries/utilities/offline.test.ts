import { describe, expect, it } from 'vitest';

import { parseSaveProgress } from './offline';

describe('parseSaveProgress', () => {
  it('reads what the worker says', () => {
    const progress = { savedCount: 3, status: 'saving', totalCount: 9 };
    expect(parseSaveProgress(progress)).toEqual(progress);
  });

  it.each([null, 'done', {}, { savedCount: 3, status: 'lost', totalCount: 9 }])(
    'ignores %j',
    (value) => {
      expect(parseSaveProgress(value)).toBeNull();
    }
  );
});
