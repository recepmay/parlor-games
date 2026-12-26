import type { CSSProperties } from 'react';

import styles from './confetti.module.scss';

const PIECE_COUNT = 36;
const COLOURS = ['word', 'brain', 'quick', 'world', 'trivia', 'bluff'];

/** Spread out by steps that share no factor with the number of pieces, so it looks random but never changes. */
const pieceStyle = (position: number): CSSProperties =>
  ({
    '--colour': `var(--cat-${COLOURS[position % COLOURS.length]})`,
    '--delay': `${(position * 7) % 12}`,
    '--drift': `${((position * 11) % 21) - 10}`,
    '--left': `${(position * 100) / PIECE_COUNT}%`,
    '--turn': `${((position * 13) % 7) - 3}`,
  }) as CSSProperties;

/**
 * Falls once over the page after something rare: a new star, a new best or all games of the day. It
 * takes no space, blocks nothing and stays away for people who asked for less motion.
 */
function Confetti() {
  return (
    <div aria-hidden="true" className={styles.root}>
      {Array.from({ length: PIECE_COUNT }, (_, position) => (
        <i className={styles.piece} key={position} style={pieceStyle(position)} />
      ))}
    </div>
  );
}

Confetti.displayName = 'Confetti';

export default Confetti;
