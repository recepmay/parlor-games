import type { Difficulty } from '@/types/game';

import { chance, weightedPick } from '@/libraries/utilities/game/random';
import { matchesAnswer } from '@/libraries/utilities/text/text';

export const ROUND_COUNT = 5;

export interface SurveyAnswer {
  aliases: readonly string[];
  /** How popular the answer is, and with it the points it scores. All answers together have 100 at most. */
  count: number;
  text: string;
}

/** The listed answer a typed guess refers to (exact, alias or near-typo), or null if it is not listed. */
export function findAnswer(guess: string, answers: readonly SurveyAnswer[]): null | SurveyAnswer {
  return (
    answers.find((surveyAnswer) =>
      matchesAnswer(guess, [surveyAnswer.text, ...surveyAnswer.aliases])
    ) ?? null
  );
}

/** The more popular an answer, the more points. */
export const pointsFor = (answer: null | SurveyAnswer): number => (answer ? answer.count : 0);

const PROFILE: Record<Difficulty, { exponent: number; missChance: number }> = {
  easy: { exponent: 0.4, missChance: 0.3 },
  hard: { exponent: 2, missChance: 0.05 },
  medium: { exponent: 1, missChance: 0.15 },
};

/** The CPU leans toward popular answers; harder levels lean harder and rarely draw a blank. */
export function cpuAnswer(
  answers: readonly SurveyAnswer[],
  difficulty: Difficulty
): null | SurveyAnswer {
  const { exponent, missChance } = PROFILE[difficulty];
  if (chance(missChance)) return null;

  return weightedPick(answers, (surveyAnswer) => Math.pow(surveyAnswer.count, exponent));
}
