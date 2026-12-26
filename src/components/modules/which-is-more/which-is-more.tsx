'use client';

import { useMemo } from 'react';

import type { GameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ChoiceRace, { type ChoiceQuestion } from '@/components/organisms/choice-race/choice-race';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import englishContent from '@/locales/en/content/which-is-more.json';

import { buildPairs, type Contender, type Pair } from './which-is-more.logic';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function WhichIsMore({ difficulty, onFinish }: GameProps) {
  const { locale, t } = useT();
  const whichIsMore = useLocalized(CONTENT);

  const questions = useMemo<ChoiceQuestion[]>(() => {
    const format = (value: number, unit: string) =>
      unit === '' ? String(value) : `${value.toLocaleString(locale)} ${unit}`;

    const unitFor = (pair: Pair) =>
      pair.kind === 'area'
        ? t('play.whichIsMore.unitArea')
        : pair.kind === 'borders'
          ? t('play.whichIsMore.unitBorders')
          : (pair.unit ?? '');

    const questionFor = (pair: Pair) =>
      pair.kind === 'area'
        ? t('play.whichIsMore.larger')
        : pair.kind === 'borders'
          ? t('play.whichIsMore.moreBorders')
          : (pair.question ?? '');

    return buildPairs(whichIsMore.groups, difficulty).map((pair, index) => {
      const winner = pair.first.value > pair.second.value ? pair.first : pair.second;

      const option = (contender: Contender) => ({
        detail: format(contender.value, unitFor(pair)),
        id: contender.label,
        label: contender.label,
      });

      return {
        correctId: winner.label,
        id: `${index}-${pair.first.label}-${pair.second.label}`,
        options: [option(pair.first), option(pair.second)],
        prompt: (
          <Heading as="h3" size="lg">
            {questionFor(pair)}
          </Heading>
        ),
        stacked: true,
      };
    });
  }, [t, locale, whichIsMore.groups, difficulty]);

  return <ChoiceRace difficulty={difficulty} onFinish={onFinish} questions={questions} />;
}

WhichIsMore.displayName = 'WhichIsMore';

export default WhichIsMore;
