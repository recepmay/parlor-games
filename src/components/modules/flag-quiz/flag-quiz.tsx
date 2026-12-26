'use client';

import * as Flags from 'country-flag-icons/react/3x2';
import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ChoiceRace, { type ChoiceQuestion } from '@/components/organisms/choice-race/choice-race';
import { countriesOfLevel, type Country } from '@/libraries/constants/game-data/countries';
import { useT } from '@/libraries/contexts/i18n-context';
import { buildOptions } from '@/libraries/utilities/game/choices';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';

import styles from './flag-quiz.module.scss';

const ROUNDS = 10;
type FlagComponent = (props: { 'aria-hidden'?: boolean; className?: string }) => React.ReactElement;
const flags = Flags as unknown as Record<string, FlagComponent | undefined>;

function FlagPicture({ country }: { country: Country }) {
  const Flag = flags[country.code];

  return Flag ? <Flag aria-hidden className={styles.flag} /> : null;
}

function FlagQuiz({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();

  const questions = useMemo<ChoiceQuestion[]>(() => {
    // Questions and wrong answers both come from the level's tier, so "hard" is a field of unfamiliar flags, not one odd flag among famous ones.
    const pool = countriesOfLevel(difficulty).filter((country) => flags[country.code]);

    return drawFresh({ keyOf: (country) => country.code, scope: 'flag-quiz' }, pool, ROUNDS).map(
      (country) => ({
        correctId: country.code,
        id: country.code,
        options: buildOptions(
          country,
          pool,
          (otherCountry) => otherCountry.name,
          4,
          (otherCountry) => otherCountry.region === country.region
        ).map((otherCountry) => ({ id: otherCountry.code, label: otherCountry.name })),
        prompt: (
          <>
            <Heading as="h3" size="lg">
              {t('play.flagQuiz.question')}
            </Heading>

            <div aria-label={t('play.flagQuiz.flagLabel')} className={styles.frame} role="img">
              <FlagPicture country={country} />
            </div>
          </>
        ),
      })
    );
  }, [t, difficulty]);

  return <ChoiceRace difficulty={difficulty} onFinish={onFinish} questions={questions} />;
}

FlagQuiz.displayName = 'FlagQuiz';

export default FlagQuiz;
