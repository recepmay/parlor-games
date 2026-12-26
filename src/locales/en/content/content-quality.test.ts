import { describe, expect, it } from 'vitest';

import { normalizeText } from '@/libraries/utilities/text/text';

import ballpark from './ballpark.json';
import emojiCinema from './emoji-cinema.json';
import oddOneOut from './odd-one-out.json';
import triviaQuiz from './trivia-quiz.json';
import trueOrFalse from './true-or-false.json';

interface Asked {
  /** Two questions with another answer are never the same question. */
  answer: string;
  text: string;
}

const SMALL_WORDS = new Set(
  'a an and are by did do does for from has have how in is it many name of on one than the to was were what which who with year'.split(
    ' '
  )
);

const MOST_SHARED_WORDS = 0.7;

const wordsOf = (text: string) =>
  new Set(
    text
      .split(/[^\p{L}\p{N}]+/u)
      .map(normalizeText)
      .filter((word) => word && !SMALL_WORDS.has(word))
  );

/** Pairs that ask for the same answer with mostly the same words, one on each line. */
function findRepeats(asked: readonly Asked[]): string {
  const entries = asked.map(({ answer, text }) => ({
    answer: normalizeText(answer.replace(/^(the|a|an) /i, '')),
    text,
    words: wordsOf(text),
  }));

  const repeats = entries.flatMap((first, position) =>
    entries.slice(position + 1).flatMap((second) => {
      if (first.answer !== second.answer) return [];
      const shared = [...first.words].filter((word) => second.words.has(word)).length;
      const smaller = Math.min(first.words.size, second.words.size);

      return shared / smaller > MOST_SHARED_WORDS ? [`${first.text} / ${second.text}`] : [];
    })
  );

  return repeats.join('\n');
}

describe('the questions', () => {
  it('notices the same question in other words', () => {
    expect(
      findRepeats([
        { answer: 'Paris', text: 'What is the capital of France?' },
        { answer: 'Paris', text: 'What is the capital city of France?' },
        { answer: 'Paris', text: 'In which city is the Louvre?' },
      ])
    ).toBe('What is the capital of France? / What is the capital city of France?');
  });

  it('come only once in the trivia quiz', () => {
    expect(
      findRepeats(triviaQuiz.questions.map(({ answer, question }) => ({ answer, text: question })))
    ).toBe('');
  });

  it('come only once in true or false', () => {
    expect(
      findRepeats(
        trueOrFalse.statements.map(({ isTrue, statement }) => ({
          answer: String(isTrue),
          text: statement,
        }))
      )
    ).toBe('');
  });

  it('come only once in ballpark', () => {
    expect(
      findRepeats(
        ballpark.questions.map(({ answer, prompt }) => ({ answer: String(answer), text: prompt }))
      )
    ).toBe('');
  });
});

describe('the emoji of films', () => {
  it('stand for one title each, in whatever order they are', () => {
    const picturesOf = (emoji: string) =>
      [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(emoji)]
        .map(({ segment }) => segment)
        .sort()
        .join('');

    const pictures = emojiCinema.titles.map(({ emoji }) => picturesOf(emoji));

    expect(pictures.filter((picture, position) => pictures.indexOf(picture) !== position)).toEqual(
      []
    );
  });
});

describe('the groups of odd one out', () => {
  it('declare every group they share a word with', () => {
    const { groups } = oddOneOut;

    const undeclared = groups.flatMap((first, position) =>
      groups
        .slice(position + 1)
        .filter(
          (second) =>
            first.items.some((item) => second.items.includes(item)) &&
            !first.overlaps?.includes(second.id) &&
            !second.overlaps?.includes(first.id)
        )
        .map((second) => `${first.id} / ${second.id}`)
    );

    expect(undeclared).toEqual([]);
  });

  it('name only groups that exist', () => {
    const ids = new Set(oddOneOut.groups.map(({ id }) => id));

    for (const { id, overlaps = [] } of oddOneOut.groups) {
      expect(
        overlaps.filter((other) => !ids.has(other)),
        id
      ).toEqual([]);
    }
  });
});
