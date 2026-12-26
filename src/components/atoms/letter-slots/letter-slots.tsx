import type { CSSProperties } from 'react';

import classNames from 'classnames';

import styles from './letter-slots.module.scss';

export interface LetterSlotsProps {
  /** The pattern to display. Non-letters (spaces, punctuation) are rendered as gaps/marks. */
  answer: string;
  label: string;
  /** Indexes of `answer` that are visible. */
  revealed: ReadonlySet<number>;
  /** Show every letter (used after the round ends). */
  showAll?: boolean;
}

/** Blank slots for a hidden word, with some letters filled in. */
function LetterSlots({ answer, label, revealed, showAll }: LetterSlotsProps) {
  // Split into words but keep each character's index in the full answer, so `revealed` still lines up.
  const words: { char: string; index: number }[][] = [[]];
  [...answer].forEach((char, index) => {
    if (char === ' ') words.push([]);
    else (words[words.length - 1] as { char: string; index: number }[]).push({ char, index });
  });

  // One tile size for the whole title, set by its longest word, so words stay visually consistent.
  const longestWord = Math.max(...words.map((word) => word.length), 1);

  return (
    <div
      aria-label={label}
      className={styles.root}
      role="img"
      style={{ '--letters': longestWord } as CSSProperties}
    >
      {words.map((word, wordIndex) => (
        <span className={styles.word} key={wordIndex}>
          {word.map(({ char, index }) => {
            if (!/[\p{L}\p{N}]/u.test(char)) {
              return (
                <span className={styles.mark} key={index}>
                  {char}
                </span>
              );
            }

            const visible = showAll || revealed.has(index);

            return (
              <span
                className={classNames(
                  styles.slot,
                  visible && styles.filled,
                  showAll && !revealed.has(index) && styles.missed
                )}
                key={index}
              >
                {visible ? char.toUpperCase() : ''}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

LetterSlots.displayName = 'LetterSlots';

export default LetterSlots;
