'use client';

import { useId, useState } from 'react';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/focus';
import layout from '@/styles/layout.module.scss';

import type { GameMode } from '../spot-it.logic';

import SpotItTutorial from '../spot-it-tutorial';
import { readFlag, writeFlag } from '../spot-it.flags';
import styles from '../spot-it.module.scss';
import { modeName, modeRules } from '../spot-it.texts';

const TUTORIAL_KEY = 'parlor:spot-it:tutorial-seen';
const PLAYER_COUNTS = [2, 3, 4];

export interface SpotItSetupProps {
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
function SpotItSetup({
  availableModes,
  chosenMode,
  onChooseMode,
  onChoosePlayerCount,
  onStart,
  playerCount,
  symbolsPerCard,
}: SpotItSetupProps) {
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
        <SpotItTutorial onDismiss={dismissTutorial} />
      ) : (
        <Button onClick={() => setIsTutorialOpen(true)} variant="ghost">
          {t('play.spotIt.showTutorial')}
        </Button>
      )}
      <div aria-labelledby={modeLabelId} className={styles.modes} role="group">
        <h3 className={styles.heading} id={modeLabelId}>
          {t('play.spotIt.chooseMode')}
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
          <span>{t('play.spotIt.players')}</span>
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
      <p className={layout.hint}>{t('play.spotIt.setupHint', { symbols: symbolsPerCard })}</p>
      <div className={styles.actions}>
        <Button onClick={onStart} ref={focusOnMount} variant="start">
          {t('play.spotIt.start')}
        </Button>
      </div>
    </div>
  );
}

SpotItSetup.displayName = 'SpotItSetup';

export default SpotItSetup;
