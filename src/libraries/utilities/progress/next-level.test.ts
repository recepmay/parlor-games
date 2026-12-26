import { describe, expect, it } from 'vitest';

import { DIFFICULTIES, LEVELS } from '@/types/game';

import { suggestLevel } from './next-level';

describe('suggestLevel', () => {
  it('goes one level up after a win, as long as there is a star to win', () => {
    const afterWin = { lossesInARow: 0, outcome: 'win' } as const;

    expect(suggestLevel({ ...afterWin, level: 'easy', levels: DIFFICULTIES, stars: 1 })).toBe(
      'medium'
    );
    expect(suggestLevel({ ...afterWin, level: 'veryEasy', levels: LEVELS, stars: 1 })).toBe('easy');
    expect(suggestLevel({ ...afterWin, level: 'easy', levels: DIFFICULTIES, stars: 3 })).toBeNull();
    expect(suggestLevel({ ...afterWin, level: 'hard', levels: DIFFICULTIES, stars: 2 })).toBeNull();
  });

  it('goes one level down only after three losses in a row', () => {
    const afterLoss = { levels: DIFFICULTIES, outcome: 'lose', stars: 0 } as const;

    expect(suggestLevel({ ...afterLoss, level: 'medium', lossesInARow: 2 })).toBeNull();
    expect(suggestLevel({ ...afterLoss, level: 'medium', lossesInARow: 3 })).toBe('easy');
    expect(suggestLevel({ ...afterLoss, level: 'easy', lossesInARow: 5 })).toBeNull();
  });
});
