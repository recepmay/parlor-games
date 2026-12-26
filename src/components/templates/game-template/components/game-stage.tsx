import { type ReactNode, useId, useRef } from 'react';

import { useT } from '@/libraries/contexts/i18n-context';
import { useHeightFloor } from '@/libraries/hooks/browser/use-height-floor';

import styles from '../game-template.module.scss';

export interface GameStageProps {
  children: ReactNode;
  /** The stage never gets lower while this stays the same, so that the page does not jump. */
  heightKey: string;
  /** Receives the place where a game draws its score board. */
  scoreSlotRef: (element: HTMLElement | null) => void;
}

/** The card the game is played on. */
function GameStage({ children, heightKey, scoreSlotRef }: GameStageProps) {
  const { t } = useT();
  const headingId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useHeightFloor(boxRef, contentRef, heightKey);

  return (
    <section aria-labelledby={headingId} className={styles.stage} data-keeps-colours>
      <h2 className="visuallyHidden" id={headingId}>
        {t('game.stageLabel')}
      </h2>

      {/* The game's score board is moved in here: a header band across the top of the card. */}
      <div className={styles.scorePanel} ref={scoreSlotRef} />

      <div className={styles.stageBody}>
        <div ref={boxRef}>
          <div className={styles.stageContent} ref={contentRef}>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

GameStage.displayName = 'GameStage';

export default GameStage;
