'use client';

import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import TypedRace, { type TypedItem } from '@/components/organisms/typed-race/typed-race';
import { useContent, useT } from '@/libraries/contexts/i18n-context';
import { sampleForLevel } from '@/libraries/utilities/levels';

import styles from './fill-the-word.module.scss';

const ROUNDS = 8;

function FillTheWord({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const { fillTheWord } = useContent();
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
