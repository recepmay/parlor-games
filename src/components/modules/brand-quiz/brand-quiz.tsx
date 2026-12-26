'use client';

import { useMemo } from 'react';

import type { GameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ChoiceRace, { type ChoiceQuestion } from '@/components/organisms/choice-race/choice-race';
import { useT } from '@/libraries/contexts/i18n-context';

import { buildBrandQuestions } from './brand-quiz.logic';
import styles from './brand-quiz.module.scss';

function BrandQuiz({ difficulty, onFinish }: GameProps) {
  const { t } = useT();

  const questions = useMemo<ChoiceQuestion[]>(
    () =>
      buildBrandQuestions(difficulty).map(({ brand, options }) => ({
        correctId: brand.name,
        id: brand.name,
        options: options.map((option) => ({ id: option.name, label: option.name })),
        prompt: (
          <>
            <Heading as="h3" size="lg">
              {t('play.brandQuiz.question')}
            </Heading>

            <p className={styles.clue}>{brand.clue}</p>
          </>
        ),
      })),
    [difficulty, t]
  );

  return <ChoiceRace difficulty={difficulty} onFinish={onFinish} questions={questions} />;
}

BrandQuiz.displayName = 'BrandQuiz';

export default BrandQuiz;
