import type { ReactNode } from 'react';

import styles from './rule-list.module.scss';

export interface RuleListProps {
  /** Shown first: a picture says it quicker. */
  example?: ReactNode;
  note?: string;
  rules: readonly string[];
}

/** How a game is played, step by step. */
function RuleList({ example, note, rules }: RuleListProps) {
  return (
    <>
      {example}

      <ol className={styles.list}>
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>

      {note && <p className={styles.note}>{note}</p>}
    </>
  );
}

RuleList.displayName = 'RuleList';

export default RuleList;
