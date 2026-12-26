import type { TableScoreProps } from './table-score';

export const TABLE_SCORE_STUB: Omit<TableScoreProps, 'onClear'> = {
  score: { day: '2026-12-26', draws: 1, names: ['Ada', 'Bo'], wins: [3, 2] },
};
