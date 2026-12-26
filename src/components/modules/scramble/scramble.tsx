'use client';

import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import TypedRace, { type TypedItem } from '@/components/organisms/typed-race/typed-race';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { wordsForTier } from '@/libraries/utilities/game/levels';
import englishContent from '@/locales/en/content/hangman.json';

import { scrambleWord } from './scramble.logic';
import styles from './scramble.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

const ROUNDS = 8;

function Scramble({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const hangman = useLocalized(CONTENT);

  const items = useMemo<TypedItem[]>(() => {
    const words = hangman.categories.flatMap((category) => category.words);

    const candidates = wordsForTier(
      words.filter((word) => /^[a-z]+$/.test(word)),
      difficulty
    );

    return drawFresh(
      { keyOf: (word) => word, scope: `scramble-${difficulty}` },
      candidates,
      ROUNDS
    ).map((word) => {
      const scrambled = scrambleWord(word);

      return {
        answer: word,
        id: word,
        prompt: (
          <>
            <p className={styles.label}>{t('play.scramble.label')}</p>

            <Heading as="h3" size="xl">
              <span aria-label={[...scrambled].join(' ')} className={styles.letters}>
                {scrambled}
              </span>
            </Heading>
          </>
        ),
      };
    });
  }, [hangman.categories, difficulty, t]);

  return (
    <TypedRace cpuDelayScale={1.5} difficulty={difficulty} items={items} onFinish={onFinish} />
  );
}

Scramble.displayName = 'Scramble';

export default Scramble;
