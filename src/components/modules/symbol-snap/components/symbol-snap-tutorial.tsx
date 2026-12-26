'use client';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

import { commonSymbol, createDeck } from '../symbol-snap.deck';
import SpotCard from './spot-card';
import styles from './symbol-snap-tutorial.module.scss';

export interface SymbolSnapTutorialProps {
  onDismiss: () => void;
}

/** The smallest deck has three symbols per card, so two example cards are easy to take in. */
const EXAMPLE_DECK = createDeck(2);
const EXAMPLE_CARDS = [0, 4] as const;
const EXAMPLE_SEED = 21;

/** A short introduction to the one idea in every mode: two cards always share exactly one symbol. */
function SymbolSnapTutorial({ onDismiss }: SymbolSnapTutorialProps) {
  const { t } = useT();

  const shared = commonSymbol(
    EXAMPLE_DECK.cards[EXAMPLE_CARDS[0]] ?? [],
    EXAMPLE_DECK.cards[EXAMPLE_CARDS[1]] ?? []
  );

  return (
    <section aria-labelledby="symbol-snap-tutorial-title" className={styles.tutorial}>
      <h3 className={styles.title} id="symbol-snap-tutorial-title">
        {t('play.symbolSnap.tutorialTitle')}
      </h3>

      <div className={styles.cards}>
        <SpotCard
          card={EXAMPLE_CARDS[0]}
          correctSymbol={shared}
          deck={EXAMPLE_DECK}
          label={t('play.symbolSnap.exampleFirst')}
          seed={EXAMPLE_SEED}
          size="small"
        />

        <SpotCard
          card={EXAMPLE_CARDS[1]}
          correctSymbol={shared}
          deck={EXAMPLE_DECK}
          label={t('play.symbolSnap.exampleSecond')}
          seed={EXAMPLE_SEED}
          size="small"
        />
      </div>

      <ol className={styles.steps}>
        <li>{t('play.symbolSnap.tutorialStepOne')}</li>

        <li>{t('play.symbolSnap.tutorialStepTwo')}</li>

        <li>{t('play.symbolSnap.tutorialStepThree')}</li>
      </ol>

      <Button onClick={onDismiss} variant="secondary">
        {t('play.symbolSnap.tutorialDone')}
      </Button>
    </section>
  );
}

SymbolSnapTutorial.displayName = 'SymbolSnapTutorial';

export default SymbolSnapTutorial;
