import Icon from '@/components/atoms/icon/icon';

import styles from './score-to-beat.module.scss';

export interface ScoreToBeatProps {
  hint: string;
  label: string;
  score: number;
}

/** The goal of a challenge, in view before the run starts. */
function ScoreToBeat({ hint, label, score }: ScoreToBeatProps) {
  return (
    <div className={styles.root}>
      <Icon className={styles.icon} name="trophy" size={24} />

      <p className={styles.goal}>
        {/* eslint-disable-next-line react/jsx-newline -- one line of text */}
        {label} <strong className={styles.score}>{score}</strong>
      </p>

      <p className={styles.hint}>{hint}</p>
    </div>
  );
}

ScoreToBeat.displayName = 'ScoreToBeat';

export default ScoreToBeat;
