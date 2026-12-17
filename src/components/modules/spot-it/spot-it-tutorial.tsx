'use client';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

import SpotCard from './spot-card';
import styles from './spot-it-tutorial.module.scss';
import { commonSymbol, createDeck } from './spot-it.deck';

export interface SpotItTutorialProps {
  onDismiss: () => void;
}

/** The smallest deck has three symbols per card, so two example cards are easy to take in. */
const EXAMPLE_DECK = createDeck(2);
const EXAMPLE_CARDS = [0, 4] as const;
const EXAMPLE_SEED = 21;

/** A short introduction to the one idea in every mode: two cards always share exactly one symbol. */
function SpotItTutorial({ onDismiss }: SpotItTutorialProps) {
  const { t } = useT();
  const shared = commonSymbol(
    EXAMPLE_DECK.cards[EXAMPLE_CARDS[0]] ?? [],
    EXAMPLE_DECK.cards[EXAMPLE_CARDS[1]] ?? []
  );

  return (
    <section aria-labelledby="spot-it-tutorial-title" className={styles.tutorial}>
      <h3 className={styles.title} id="spot-it-tutorial-title">
        {t('play.spotIt.tutorialTitle')}
      </h3>
      <div className={styles.cards}>
        <SpotCard
          card={EXAMPLE_CARDS[0]}
          correctSymbol={shared}
          deck={EXAMPLE_DECK}
          label={t('play.spotIt.exampleFirst')}
          seed={EXAMPLE_SEED}
          size="small"
        />
        <SpotCard
          card={EXAMPLE_CARDS[1]}
          correctSymbol={shared}
          deck={EXAMPLE_DECK}
          label={t('play.spotIt.exampleSecond')}
          seed={EXAMPLE_SEED}
          size="small"
        />
      </div>
      <ol className={styles.steps}>
        <li>{t('play.spotIt.tutorialStepOne')}</li>
        <li>{t('play.spotIt.tutorialStepTwo')}</li>
        <li>{t('play.spotIt.tutorialStepThree')}</li>
      </ol>
      <Button onClick={onDismiss} variant="secondary">
        {t('play.spotIt.tutorialDone')}
      </Button>
    </section>
  );
}

SpotItTutorial.displayName = 'SpotItTutorial';

export default SpotItTutorial;
