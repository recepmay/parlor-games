import styles from './rule-list.module.scss';

export interface RuleListProps {
  note?: string;
  rules: readonly string[];
}

/** How a game is played, step by step. */
function RuleList({ note, rules }: RuleListProps) {
  return (
    <>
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
