import type { SeatTone } from '@/types/players';

import Button from '@/components/molecules/button/button';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from './pass-screen.module.scss';

export interface PassScreenProps {
  /** The button that hands over, for example "I am ready". */
  buttonLabel: string;
  /** What to do, for example "Give the device to Player 2". */
  description: string;
  onReady: () => void;
  /** The heading. */
  title: string;
  /** The colour of the player who is about to play. */
  tone: SeatTone;
}

/**
 * Stands in place of the board between two turns of a game with secret information,
 * so that the player who is putting the device down is not seen by the one picking it up.
 * The secret itself must not be rendered while this is on screen.
 */
function PassScreen({ buttonLabel, description, onReady, title, tone }: PassScreenProps) {
  return (
    <section aria-labelledby="pass-screen-title" className={styles.root} data-tone={tone}>
      <h3 className={styles.title} id="pass-screen-title">
        {title}
      </h3>

      <p className={styles.description}>{description}</p>

      <Button icon="play" onClick={onReady} ref={focusOnMount} size="lg" variant="accent">
        {buttonLabel}
      </Button>
    </section>
  );
}

PassScreen.displayName = 'PassScreen';

export default PassScreen;
