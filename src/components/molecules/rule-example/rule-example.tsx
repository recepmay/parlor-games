import type { CSSProperties } from 'react';

import classNames from 'classnames';

import { type ExampleBoard, readSquare } from '@/libraries/constants/rule-examples';

import styles from './rule-example.module.scss';

export interface RuleExampleProps {
  boards: readonly ExampleBoard[];
  /** What each board shows, in the same order. The boards themselves are only for who can see them. */
  captions: readonly string[];
}

/** Small boards beside each other: this is the situation, and this is what comes of it. */
function RuleExample({ boards, captions }: RuleExampleProps) {
  return (
    <ol className={styles.root}>
      {boards.map((board, step) => (
        <li className={styles.step} key={captions[step]}>
          <div
            aria-hidden="true"
            className={styles.board}
            style={{ '--columns': board[0]?.split(' ').length } as CSSProperties}
          >
            {board.flatMap((line, row) =>
              line.split(' ').map((word, column) => {
                const { isMarked, text, tone } = readSquare(word);

                return (
                  <span
                    className={classNames(styles.square, styles[tone], isMarked && styles.marked)}
                    key={`${row}:${column}`}
                  >
                    {text}
                  </span>
                );
              })
            )}
          </div>

          <p className={styles.caption}>{captions[step]}</p>
        </li>
      ))}
    </ol>
  );
}

RuleExample.displayName = 'RuleExample';

export default RuleExample;
