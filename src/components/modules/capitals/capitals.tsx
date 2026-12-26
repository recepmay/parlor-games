'use client';

import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ChoiceRace, { type ChoiceQuestion } from '@/components/organisms/choice-race/choice-race';
import { countriesOfLevel } from '@/libraries/constants/game-data/countries';
import { useT } from '@/libraries/contexts/i18n-context';

import { buildQuestions, ROUND_COUNT } from './capitals.logic';

function Capitals({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();

  const questions = useMemo<ChoiceQuestion[]>(
    () =>
      buildQuestions(ROUND_COUNT, countriesOfLevel(difficulty)).map(
        ({ country, direction, options }) => ({
          correctId: country.code,
          id: country.code,
          options: options.map((otherCountry) => ({
            detail: direction === 'capitalOf' ? otherCountry.name : otherCountry.capital,
            id: otherCountry.code,
            label: direction === 'capitalOf' ? otherCountry.capital : otherCountry.name,
          })),
          prompt: (
            <Heading as="h3" size="lg">
              {direction === 'capitalOf'
                ? t('play.capitals.capitalOf', { country: country.name })
                : t('play.capitals.countryOf', { capital: country.capital })}
            </Heading>
          ),
        })
      ),
    [t, difficulty]
  );

  return <ChoiceRace difficulty={difficulty} onFinish={onFinish} questions={questions} />;
}

Capitals.displayName = 'Capitals';

export default Capitals;
