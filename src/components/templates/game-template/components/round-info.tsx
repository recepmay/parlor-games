import type { ReactNode } from 'react';

import { useT } from '@/libraries/contexts/i18n-context';

import styles from '../game-template.module.scss';

export interface RoundInfoProps {
  /** Replaces what the game itself says, for a run with another goal. */
  goal?: ReactNode;
  /** Receives the place where a game writes its messages. */
  slotRef: (element: HTMLElement | null) => void;
}

/** What is going on in the round: whose turn it is, or what to do. */
function RoundInfo({ goal, slotRef }: RoundInfoProps) {
  const { t } = useT();

  return (
    <aside aria-label={t('game.infoLabel')} className={styles.info}>
      <p className={styles.infoTitle}>{t('game.infoLabel')}</p>

      {goal}

      {/* With another goal, the texts of the game about its own would only confuse. */}
      <div className={styles.infoTarget} hidden={goal !== undefined} ref={slotRef} />

      {!goal && <p className={styles.infoHint}>{t('game.infoEmpty')}</p>}
    </aside>
  );
}

RoundInfo.displayName = 'RoundInfo';

export default RoundInfo;
