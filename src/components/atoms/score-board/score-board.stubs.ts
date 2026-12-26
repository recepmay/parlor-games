import type { ScoreBoardProps } from './score-board';

export const SCORE_BOARD_STUB: ScoreBoardProps = {
  cpu: { label: 'CPU', score: 2 },
  middle: 'Round 3 of 5',
  you: { active: true, label: 'You', score: 3 },
};
