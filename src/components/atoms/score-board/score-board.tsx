import type { ReactNode } from 'react';

import classNames from 'classnames';

import styles from './score-board.module.scss';

export interface ScoreBoardProps {
  cpu: ScoreSide;
  /** Centre slot: round counter, timer, etc. */
  middle?: ReactNode;
  you: ScoreSide;
}

export interface ScoreSide {
  /** Highlights the side whose turn it is. */
  active?: boolean;
  label: string;
  /** For a figure that is not an opponent (a goal, a mine count): neutral colours instead of red. */
  neutral?: boolean;
  score: number | string;
}

function ScoreBoard({ cpu, middle, you }: ScoreBoardProps) {
  return (
    <div className={styles.root}>
      <Side side={you} tone="you" />
      {middle && <div className={styles.middle}>{middle}</div>}
      <Side side={cpu} tone={cpu.neutral ? 'neutral' : 'cpu'} />
    </div>
  );
}

function Side({ side, tone }: { side: ScoreSide; tone: 'cpu' | 'neutral' | 'you' }) {
  return (
    <div
      aria-current={side.active ? 'true' : undefined}
      className={classNames(styles.side, styles[tone], side.active && styles.active)}
    >
      <span className={styles.label}>{side.label}</span>
      <span className={styles.score}>{side.score}</span>
    </div>
  );
}

ScoreBoard.displayName = 'ScoreBoard';

export default ScoreBoard;
