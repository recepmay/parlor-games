import { describe, expect, it } from 'vitest';

import { challengeHref, judgeChallenge, readChallenge } from './challenge-link';

describe('a challenge link', () => {
  it('brings the same game, level, course and score to the friend', () => {
    const challenge = {
      level: 'hard',
      score: 14,
      seed: 4_000_000_000,
      slug: 'gap-glider',
    } as const;

    expect(readChallenge(new URL(challengeHref(challenge), 'https://example.com').search)).toEqual(
      challenge
    );
  });

  it('is refused when somebody changed it into nonsense', () => {
    for (const search of [
      '',
      '?game=nothing&level=easy&seed=1&score=1',
      '?game=sudoku&level=easy&seed=1&score=1',
      '?game=gap-glider&level=extreme&seed=1&score=1',
      '?game=gap-glider&level=easy&seed=-1&score=1',
      '?game=gap-glider&level=easy&seed=1.5&score=1',
      '?game=gap-glider&level=easy&seed=1&score=1e99',
      '?game=gap-glider&level=easy&seed=1',
    ])
      expect(readChallenge(search), search).toBeNull();
  });
});

describe('judging a challenge', () => {
  it('asks for a better score, not the same one', () => {
    expect(judgeChallenge(15, 14)).toBe('win');
    expect(judgeChallenge(14, 14)).toBe('draw');
    expect(judgeChallenge(3, 14)).toBe('lose');
  });
});
