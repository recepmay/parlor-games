'use client';

import { useMemo } from 'react';

import type { GameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import TypedRace, { type TypedItem } from '@/components/organisms/typed-race/typed-race';
import { useContent, useT } from '@/libraries/contexts/i18n-context';
import { wordsForLevel } from '@/libraries/utilities/levels';
import { sample } from '@/libraries/utilities/random';

import { scrambleWord } from './scramble.logic';
import styles from './scramble.module.scss';

const ROUNDS = 8;
const EASY_MAX_LETTERS = 5;
const MEDIUM_MAX_LETTERS = 7;

function Scramble({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const { hangman } = useContent();
  const items = useMemo<TypedItem[]>(() => {
    const words = hangman.categories.flatMap((category) => category.words);
    const candidates = wordsForLevel(
      words.filter((word) => /^[a-z]+$/.test(word)),
      difficulty,
      EASY_MAX_LETTERS,
      MEDIUM_MAX_LETTERS
    );
    return sample(candidates, ROUNDS).map((word) => {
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
