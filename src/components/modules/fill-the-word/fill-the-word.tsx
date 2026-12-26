'use client';

import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import TypedRace, { type TypedItem } from '@/components/organisms/typed-race/typed-race';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { sampleForLevel } from '@/libraries/utilities/game/levels';
import englishContent from '@/locales/en/content/fill-the-word.json';

import styles from './fill-the-word.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

const ROUNDS = 8;

function FillTheWord({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const fillTheWord = useLocalized(CONTENT);

  const items = useMemo<TypedItem[]>(
    () =>
      sampleForLevel(fillTheWord.clues, ROUNDS, difficulty, {
        keyOf: (clue) => clue.answer,
        scope: 'fill-the-word',
      }).map((character) => ({
        aliases: 'aliases' in character ? (character.aliases as string[]) : [],
        answer: character.answer,
        id: character.answer,
        prompt: (
          <>
            <p className={styles.label}>{t('play.fillTheWord.clueLabel')}</p>

            <Heading as="h3" size="lg">
              {character.clue}
            </Heading>
          </>
        ),
      })),
    [fillTheWord.clues, difficulty, t]
  );

  return <TypedRace difficulty={difficulty} items={items} onFinish={onFinish} />;
}

FillTheWord.displayName = 'FillTheWord';

export default FillTheWord;
