'use client';

import { useId, useState } from 'react';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import layout from '@/styles/layout.module.scss';

import type { GameMode } from '../symbol-snap.logic';

import { readFlag, writeFlag } from '../symbol-snap.flags';
import styles from '../symbol-snap.module.scss';
import { modeName, modeRules } from '../symbol-snap.texts';
import SymbolSnapTutorial from './symbol-snap-tutorial';

const TUTORIAL_KEY = 'bentolino:symbol-snap:tutorial-seen';
const PLAYER_COUNTS = [2, 3, 4];

export interface SymbolSnapSetupProps {
  availableModes: readonly GameMode[];
  chosenMode: GameMode;
  onChooseMode: (mode: GameMode) => void;
  onChoosePlayerCount: (count: number) => void;
  onStart: () => void;
  /** How many people play, when that can be chosen. */
  playerCount: null | number;
  symbolsPerCard: number;
}

/** What is chosen before a game: the way of playing, and how many people play. */
function SymbolSnapSetup({
  availableModes,
  chosenMode,
  onChooseMode,
  onChoosePlayerCount,
  onStart,
  playerCount,
  symbolsPerCard,
}: SymbolSnapSetupProps) {
  const { t } = useT();
  const modeLabelId = useId();
  const [isTutorialOpen, setIsTutorialOpen] = useState(() => !readFlag(TUTORIAL_KEY));

  const dismissTutorial = () => {
    setIsTutorialOpen(false);
    writeFlag(TUTORIAL_KEY, true);
  };

  return (
    <div className={layout.stack}>
      {isTutorialOpen ? (
        <SymbolSnapTutorial onDismiss={dismissTutorial} />
      ) : (
        <Button onClick={() => setIsTutorialOpen(true)} variant="ghost">
          {t('play.symbolSnap.showTutorial')}
        </Button>
      )}

      <div aria-labelledby={modeLabelId} className={styles.modes} role="group">
        <h3 className={styles.heading} id={modeLabelId}>
          {t('play.symbolSnap.chooseMode')}
        </h3>

        {availableModes.map((entry) => (
          <button
            aria-pressed={chosenMode === entry}
            className={styles.modeButton}
            key={entry}
            onClick={() => onChooseMode(entry)}
            type="button"
          >
            <span className={styles.modeName}>{modeName(entry, t)}</span>

            <span className={styles.modeRules}>{modeRules(entry, t)}</span>
          </button>
        ))}
      </div>

      {playerCount !== null ? (
        <div className={styles.counter}>
          <span>{t('play.symbolSnap.players')}</span>

          {PLAYER_COUNTS.map((count) => (
            <Button
              aria-pressed={playerCount === count}
              key={count}
              onClick={() => onChoosePlayerCount(count)}
              variant={playerCount === count ? 'primary' : 'secondary'}
            >
              {count}
            </Button>
          ))}
        </div>
      ) : null}

      <p className={layout.hint}>{t('play.symbolSnap.setupHint', { symbols: symbolsPerCard })}</p>

      <div className={styles.actions}>
        <Button onClick={onStart} ref={focusOnMount} variant="start">
          {t('play.symbolSnap.start')}
        </Button>
      </div>
    </div>
  );
}

SymbolSnapSetup.displayName = 'SymbolSnapSetup';

export default SymbolSnapSetup;
