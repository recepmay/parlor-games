import classNames from 'classnames';

import type { Card, Rank, Suit } from '@/components/modules/high-card/high-card.logic';

import styles from './playing-card.module.scss';

const FACE: Partial<Record<Rank, string>> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = (rank: Rank): string => FACE[rank] ?? String(rank);

const SUIT_PATH: Record<Suit, string> = {
  clubs:
    'M50 8 C38 8 30 16 30 26 C30 32 33 37 37 40 C34 38 31 37 27 37 C17 37 9 45 9 55 C9 65 17 73 27 73 C35 73 41 68 46 62 C46 72 44 82 36 94 H64 C56 82 54 72 54 62 C59 68 65 73 73 73 C83 73 91 65 91 55 C91 45 83 37 73 37 C69 37 66 38 63 40 C67 37 70 32 70 26 C70 16 62 8 50 8 Z',
  diamonds: 'M50 6 L88 50 L50 94 L12 50 Z',
  hearts:
    'M50 92 C50 92 10 62 10 34 C10 18 22 8 34 8 C42 8 48 12 50 18 C52 12 58 8 66 8 C78 8 90 18 90 34 C90 62 50 92 50 92 Z',
  spades:
    'M50 8 C50 8 14 38 14 62 C14 78 28 86 40 80 C38 90 34 94 28 96 H72 C66 94 62 90 60 80 C72 86 86 78 86 62 C86 38 50 8 50 8 Z',
};

export interface PlayingCardProps {
  card?: Card;
  className?: string;
  /** Accessible name. For hidden cards describe it as a face-down card. */
  label: string;
  size?: 'lg' | 'md';
}

export function SuitIcon({ className, suit }: { className?: string; suit: Suit }) {
  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox="0 0 100 100">
      <path d={SUIT_PATH[suit]} fill="currentColor" />
    </svg>
  );
}

function PlayingCard({ card, className, label, size = 'md' }: PlayingCardProps) {
  if (!card) {
    return (
      <span
        aria-label={label}
        className={classNames(styles.card, styles.back, styles[size], className)}
        role="img"
      />
    );
  }
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  return (
    <span
      aria-label={label}
      className={classNames(styles.card, styles.face, red && styles.red, styles[size], className)}
      role="img"
    >
      <span className={styles.corner}>
        <span className={styles.rank}>{rankLabel(card.rank)}</span>
        <SuitIcon className={styles.cornerSuit} suit={card.suit} />
      </span>
      <SuitIcon className={styles.centre} suit={card.suit} />
    </span>
  );
}

PlayingCard.displayName = 'PlayingCard';

export default PlayingCard;
