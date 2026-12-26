import Heading from '@/components/atoms/heading/heading';
import RuleList from '@/components/molecules/rule-list/rule-list';

import styles from './game-rules.module.scss';

export interface GameRulesProps {
  heading: string;
  note?: string;
  rules: string[];
}

/** The "how to play" list. A native <details> keeps it keyboard accessible with no JS. */
function GameRules({ heading, note, rules }: GameRulesProps) {
  return (
    <details className={styles.root}>
      <summary className={styles.summary}>
        <Heading as="h2" size="sm">
          {heading}
        </Heading>
      </summary>

      <div className={styles.rules}>
        <RuleList note={note} rules={rules} />
      </div>
    </details>
  );
}

GameRules.displayName = 'GameRules';

export default GameRules;
