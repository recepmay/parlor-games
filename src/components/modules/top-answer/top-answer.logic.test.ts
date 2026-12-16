import { describe, expect, it } from 'vitest';

import content from '@/locales/en/content/top-answer.json';

import { cpuAnswer, findAnswer, judge, pointsFor, type SurveyAnswer } from './top-answer.logic';

const answers: SurveyAnswer[] = [
  { aliases: ['sun cream'], count: 28, text: 'Sunscreen' },
  { aliases: [], count: 24, text: 'Towel' },
  { aliases: ['parasol'], count: 8, text: 'Umbrella' },
];

describe('top answer rules', () => {
  it('finds an answer by name, alias, case, accent and small typo', () => {
    expect(findAnswer('sunscreen', answers)?.text).toBe('Sunscreen');
    expect(findAnswer('  Sun Cream ', answers)?.text).toBe('Sunscreen');
    expect(findAnswer('umbrela', answers)?.text).toBe('Umbrella');
    expect(findAnswer('parasol', answers)?.text).toBe('Umbrella');
  });

  it('does not match answers nobody gave, or empty input', () => {
    expect(findAnswer('flippers', answers)).toBeNull();
    expect(findAnswer('', answers)).toBeNull();
  });

  it('scores the number of people who said it, and 0 for none', () => {
    expect(pointsFor(answers[0] as SurveyAnswer)).toBe(28);
    expect(pointsFor(null)).toBe(0);
  });

  it('a hard CPU picks the top answer more often than an easy one', () => {
    const topRate = (difficulty: 'easy' | 'hard') =>
      Array.from({ length: 2000 }, () => cpuAnswer(answers, difficulty)).filter(
        (answer) => answer?.text === 'Sunscreen'
      ).length / 2000;
    expect(topRate('hard')).toBeGreaterThan(topRate('easy'));
  });

  it('judges by total points', () => {
    expect(judge(50, 40)).toBe('win');
    expect(judge(10, 40)).toBe('lose');
    expect(judge(40, 40)).toBe('draw');
  });

  it('ships questions whose counts never exceed 100 people', () => {
    expect(content.questions.length).toBeGreaterThanOrEqual(5);
    content.questions.forEach((question) => {
      expect(question.answers.reduce((sum, value) => sum + value.count, 0)).toBeLessThanOrEqual(
        100
      );
    });
  });
});
