import classNames from 'classnames';

import type { MatchPlace, Tournament } from '@/libraries/utilities/game/tournament';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from '../tournament-template.module.scss';

export interface BracketProps {
  next: MatchPlace | null;
  rounds: Tournament['rounds'];
}

const ROUND_NAMES = { 1: 'final', 2: 'semiFinal', 4: 'firstRound' } as const;

/** Who plays whom, round after round, with the winners moving on. */
function Bracket({ next, rounds }: BracketProps) {
  const { t } = useT();

  return (
    <div className={styles.bracket}>
      {rounds.map((matches, round) => (
        <section className={styles.round} key={round}>
          <h2 className={styles.roundName}>
            {t(`tournament.${ROUND_NAMES[matches.length as keyof typeof ROUND_NAMES]}`)}
          </h2>

          <ol className={styles.matches}>
            {matches.map(({ first, isBye, second, winner }, match) => (
              <li
                className={classNames(
                  styles.match,
                  next?.round === round && next.match === match && styles.next
                )}
                key={match}
              >
                {[first, second].map((name, side) => (
                  <span
                    className={classNames(
                      styles.side,
                      name !== null && name === winner && styles.winner,
                      winner !== null && name !== winner && styles.out
                    )}
                    key={side}
                  >
                    {name ?? (isBye ? t('tournament.bye') : t('tournament.open'))}

                    {name !== null && name === winner && !isBye && (
                      <>
                        <Icon name="check" size={16} />

                        <span className="visuallyHidden">{t('tournament.won')}</span>
                      </>
                    )}
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

Bracket.displayName = 'Bracket';

export default Bracket;
