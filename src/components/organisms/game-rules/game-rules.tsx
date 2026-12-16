import Heading from '@/components/atoms/heading/heading';

import styles from './game-rules.module.scss';

export interface GameRulesProps {
  heading: string;
  note?: string;
  rules: string[];
}

/** The "how to play" list. A native <details> keeps it keyboard accessible with no JS. */
function GameRules({ heading, note, rules }: GameRulesProps) {
  return (
    <details className={styles.root} open>
      <summary className={styles.summary}>
        <Heading as="h2" size="sm">
          {heading}
        </Heading>
      </summary>
      <ol className={styles.list}>
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
      {note && <p className={styles.note}>{note}</p>}
    </details>
  );
}

GameRules.displayName = 'GameRules';

export default GameRules;
