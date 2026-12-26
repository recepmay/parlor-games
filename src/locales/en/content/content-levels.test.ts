import { describe, expect, it } from 'vitest';

import { LANDMARKS } from '@/libraries/constants/game-data/landmarks';
import { LEVELS } from '@/types/game';

import emojiCinema from './emoji-cinema.json';
import fillTheWord from './fill-the-word.json';
import hangman from './hangman.json';
import triviaQuiz from './trivia-quiz.json';
import trueOrFalse from './true-or-false.json';

const countByLevel = (entries: readonly { difficulty?: string; level?: string }[]) =>
  Object.fromEntries(
    LEVELS.map((level) => [
      level,
      entries.filter((entry) => (entry.level ?? entry.difficulty) === level).length,
    ])
  );

describe('the content of the games with five levels', () => {
  it('has trivia questions in every level, with four different options each', () => {
    const counts = countByLevel(triviaQuiz.questions);
    LEVELS.forEach((level) => expect(counts[level], level).toBeGreaterThanOrEqual(40));

    for (const question of triviaQuiz.questions) {
      expect(new Set([question.answer, ...question.wrong]).size, question.question).toBe(4);
    }

    expect(new Set(triviaQuiz.questions.map((question) => question.question)).size).toBe(
      triviaQuiz.questions.length
    );
  });

  it('has enough trivia in every category and level pair to play on', () => {
    const categories = new Set(triviaQuiz.questions.map((question) => question.category));
    expect(categories.size).toBe(7);

    for (const category of categories) {
      for (const level of LEVELS) {
        const found = triviaQuiz.questions.filter(
          (question) => question.category === category && question.difficulty === level
        );

        expect(found.length, `${category} ${level}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('has true and false statements in every level, mixing both answers', () => {
    LEVELS.forEach((level) => {
      const inLevel = trueOrFalse.statements.filter((statement) => statement.difficulty === level);
      expect(inLevel.length, level).toBeGreaterThanOrEqual(12);
      expect(
        inLevel.some((statement) => statement.isTrue),
        level
      ).toBe(true);
      expect(
        inLevel.some((statement) => !statement.isTrue),
        level
      ).toBe(true);
    });
  });

  it('has hangman words that are lower case letters, with no repeats inside a category', () => {
    for (const category of hangman.categories) {
      expect(category.words.length, category.id).toBeGreaterThanOrEqual(20);
      expect(new Set(category.words).size, category.id).toBe(category.words.length);
      category.words.forEach((word) => expect(word, word).toMatch(/^[a-z]+$/));
    }
  });

  it('has clues and film titles in every level', () => {
    const clues = countByLevel(fillTheWord.clues);
    const titles = countByLevel(emojiCinema.titles);
    LEVELS.forEach((level) => {
      expect(clues[level], `clues ${level}`).toBeGreaterThanOrEqual(15);
      expect(titles[level], `titles ${level}`).toBeGreaterThanOrEqual(10);
    });
  });

  it('has landmarks in every level, each with a position on Earth', () => {
    const counts = countByLevel(LANDMARKS);
    LEVELS.forEach((level) => expect(counts[level], level).toBeGreaterThanOrEqual(10));

    for (const landmark of LANDMARKS) {
      expect(Math.abs(landmark.lat), landmark.name).toBeLessThanOrEqual(90);
      expect(Math.abs(landmark.lng), landmark.name).toBeLessThanOrEqual(180);
    }
  });
});
