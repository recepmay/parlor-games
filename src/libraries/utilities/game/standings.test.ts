import { describe, expect, it } from 'vitest';

import { createRoster } from './roster';
import { rankScores, winnersOf } from './standings';

const roster = createRoster({
  humanCount: 4,
  mode: 'party',
  nameFor: (position) => `P${position + 1}`,
});

const scores = (values: number[]) =>
  values.map((score, index) => ({ score, seatId: `seat-${index + 1}` }));

describe('rankScores', () => {
  it('puts the highest score first when higher is better', () => {
    const standings = rankScores(roster, scores([10, 40, 20, 30]), 'highest');

    expect(standings.map((standing) => standing.name)).toEqual(['P2', 'P4', 'P3', 'P1']);
    expect(standings.map((standing) => standing.rank)).toEqual([1, 2, 3, 4]);
  });

  it('puts the lowest score first when lower is better', () => {
    expect(rankScores(roster, scores([10, 40, 20, 30]), 'lowest')[0]?.name).toBe('P1');
  });

  it('shares a rank between equal scores and skips the next one', () => {
    const standings = rankScores(roster, scores([30, 30, 20, 10]), 'highest');

    expect(standings.map((standing) => standing.rank)).toEqual([1, 1, 3, 4]);
    expect(winnersOf(standings)).toHaveLength(2);
  });

  it('formats scores for display and leaves out seats that have not scored', () => {
    const standings = rankScores(roster, scores([5, 7]), 'highest', (score) => `${score} pts`);

    expect(standings).toHaveLength(2);
    expect(standings[0]?.display).toBe('7 pts');
  });
});
