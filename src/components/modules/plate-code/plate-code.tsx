'use client';

import { useMemo } from 'react';

import type { GameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ChoiceRace, { type ChoiceQuestion } from '@/components/organisms/choice-race/choice-race';
import { useT } from '@/libraries/contexts/i18n-context';
import { shuffle } from '@/libraries/utilities/game/random';

import {
  buildProvinceOptions,
  buildQuestions,
  OPTION_COUNT,
  type Province,
  provincesFor,
} from './plate-code.logic';
import styles from './plate-code.module.scss';

function formatPlate(plate: number): string {
  return String(plate).padStart(2, '0');
}

function PlateCode({ difficulty, onFinish }: GameProps) {
  const { t } = useT();

  const questions = useMemo<ChoiceQuestion[]>(() => {
    const pool = provincesFor(difficulty);

    return buildQuestions(difficulty).map(({ kind, province }) => {
      if (kind === 'province-of-code') {
        return {
          correctId: String(province.plate),
          id: `${kind}-${province.plate}`,
          options: buildProvinceOptions(province, pool).map((option) => ({
            id: String(option.plate),
            label: option.name,
          })),
          prompt: (
            <>
              <Heading as="h3" size="lg">
                {t('play.plateCode.whichProvince')}
              </Heading>

              <PlatePicture
                code={formatPlate(province.plate)}
                label={t('play.plateCode.plateLabel', { code: formatPlate(province.plate) })}
              />
            </>
          ),
        };
      }

      const codes = shuffle([
        province,
        ...shuffle(pool.filter((other) => other.plate !== province.plate)).slice(
          0,
          OPTION_COUNT - 1
        ),
      ]);

      return {
        correctId: String(province.plate),
        id: `${kind}-${province.plate}`,
        options: codes.map((option: Province) => ({
          id: String(option.plate),
          label: formatPlate(option.plate),
        })),
        prompt: (
          <>
            <Heading as="h3" size="lg">
              {t('play.plateCode.whichCode')}
            </Heading>

            <p className={styles.provinceName}>{province.name}</p>
          </>
        ),
      };
    });
  }, [difficulty, t]);

  return <ChoiceRace difficulty={difficulty} onFinish={onFinish} questions={questions} />;
}

function PlatePicture({ code, label }: { code: string; label: string }) {
  return (
    <div aria-label={label} className={styles.plate} role="img">
      <span aria-hidden="true" className={styles.plateStrip} />

      <span aria-hidden="true" className={styles.plateCode}>
        {code}
      </span>
    </div>
  );
}

PlateCode.displayName = 'PlateCode';

export default PlateCode;
