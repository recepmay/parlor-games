import classNames from 'classnames';
import Link from 'next/link';

import type { Category } from '@/libraries/constants/games';
import type { IconName } from '@/libraries/constants/icons';

import Icon from '@/components/atoms/icon/icon';

import styles from './daily-cards.module.scss';

export interface DailyCard {
  category: Category;
  href: string;
  icon: IconName;
  isCurrent: boolean;
  isDone: boolean;
  /** What kind of game it is, such as "Word". */
  kind: string;
  /** The result, or what there is to do. */
  status: string;
  title: string;
}

export interface DailyCardsProps {
  cards: readonly DailyCard[];
  /** Names the list for assistive technology. */
  label: string;
}

/** The three games of a day side by side, with what was reached in each. */
function DailyCards({ cards, label }: DailyCardsProps) {
  return (
    <ul aria-label={label} className={styles.root}>
      {cards.map((card) => (
        <li key={card.kind}>
          <Link
            aria-current={card.isCurrent ? 'page' : undefined}
            className={classNames(
              styles.card,
              styles[card.category],
              card.isCurrent && styles.current
            )}
            href={card.href}
          >
            <span className={styles.badge}>
              <Icon name={card.isDone ? 'check' : card.icon} size={22} />
            </span>

            <span className={styles.kind}>{card.kind}</span>

            <span className={styles.title}>{card.title}</span>

            <span className={styles.status}>{card.status}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

DailyCards.displayName = 'DailyCards';

export default DailyCards;
