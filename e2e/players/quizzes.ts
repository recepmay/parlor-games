import { BRANDS } from '@/libraries/constants/game-data/brands';
import countries from '@/libraries/constants/game-data/countries.json';
import plates from '@/libraries/constants/game-data/turkey-plates.json';
import ballpark from '@/locales/en/content/ballpark.json';
import cinema from '@/locales/en/content/emoji-cinema.json';
import clues from '@/locales/en/content/fill-the-word.json';
import hangman from '@/locales/en/content/hangman.json';
import topAnswer from '@/locales/en/content/top-answer.json';
import trivia from '@/locales/en/content/trivia-quiz.json';
import statements from '@/locales/en/content/true-or-false.json';
import comparisons from '@/locales/en/content/which-is-more.json';

import type { Table } from '../support/table';

import { trySomething } from './anybody';
import { memoryOf, ONWARDS, type Player } from './player';

const escapeForPattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Plays a quiz in which the answer is one of the buttons. */
const choosing = (answerTo: (question: string) => string | undefined): Player => ({
  pace: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const answer = answerTo(await table.text());
    if (answer) await table.press(new RegExp(`^${escapeForPattern(answer)}$`));
  },
});

/** Plays a quiz in which the answer has to be typed. */
const typing = (answerTo: (question: string) => string | undefined): Player => ({
  pace: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const answer = answerTo(await table.text());
    if (answer) await table.type(answer);
  },
});

export const capitalsExpert = choosing((question) => {
  const country = countries.find(({ name }) => question.includes(`capital of ${name}?`));

  return (
    country?.capital ??
    countries.find(({ capital }) => question.includes(`${capital} is the capital of`))?.name
  );
});

export const platesExpert: Player = {
  pace: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const question = await table.text();
    const twoDigits = (plate: number) => String(plate).padStart(2, '0');

    if (question.includes('Which province')) {
      const code = /^\s*(\d{2})\s*$/m.exec(question)?.[1];
      const province = plates.find(({ plate }) => twoDigits(plate) === code);
      if (province) await table.press(new RegExp(`^${province.name}$`));
    } else {
      const province = plates.find(({ name }) =>
        question.split('\n').some((line) => line.trim() === name)
      );

      if (province) await table.press(new RegExp(`^${twoDigits(province.plate)}$`));
    }
  },
};

export const brandsExpert = choosing(
  (question) => BRANDS.find(({ clue }) => question.includes(clue))?.name
);

export const triviaExpert = choosing(
  (text) => trivia.questions.find(({ question }) => text.includes(question))?.answer
);

export const factChecker = choosing((text) => {
  const known = statements.statements.find(({ statement }) => text.includes(statement));

  return known && (known.isTrue ? 'True' : 'False');
});

export const comparer: Player = {
  pace: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const question = await table.text();
    const options = (await table.buttons()).map(({ name }) => name);
    const group = comparisons.groups.find((candidate) => question.includes(candidate.question));

    const valueOf = (option: string) => {
      const country = countries.find(({ name }) => option.startsWith(name));
      if (group) return group.items.find(({ label }) => option.startsWith(label))?.value ?? 0;

      return (question.includes('borders') ? country?.borderCount : country?.area) ?? 0;
    };

    const [best] = options.toSorted((first, second) => valueOf(second) - valueOf(first));
    if (best) await table.press(new RegExp(`^${escapeForPattern(best)}$`));
  },
};

export const filmExpert = typing(
  (question) => cinema.titles.find(({ emoji }) => question.includes(emoji))?.title
);

export const clueExpert = typing(
  (question) => clues.clues.find(({ clue }) => question.includes(clue))?.answer
);

const HANGMAN_WORDS = hangman.categories.flatMap(({ words }) => words);

const sorted = (word: string) => [...word].sort().join('');

export const unscrambler = typing((question) => {
  const letters = /unscramble the word\s+([a-z]+)/i.exec(question)?.[1]?.toLowerCase() ?? '';

  return HANGMAN_WORDS.find((word) => sorted(word) === sorted(letters));
});

export const surveyExpert = typing((question) => {
  const survey = topAnswer.questions.find(({ prompt }) => question.includes(prompt));

  return survey?.answers[0]?.text;
});

export const estimator = typing((question) => {
  const known = ballpark.questions.find(({ prompt }) => question.includes(prompt));

  return known && String(known.answer);
});

const triedLetters = memoryOf(() => new Set<string>());

/** Only tries letters that are in a word that still fits, the most common one first. */
export const hangmanExpert: Player = {
  pace: 200,
  patience: 40,
  takeTurn: async (table) => {
    const tried = triedLetters(table);

    const pattern = await table.stage
      .locator('[aria-label^="Secret word"]')
      .first()
      .evaluate((element) =>
        [...element.querySelectorAll(':scope > span > *')].map(
          (slot) => (slot.textContent ?? '').trim().toLowerCase() || '.'
        )
      );

    const shown = new RegExp(`^${pattern.join('')}$`);
    const fitting = HANGMAN_WORDS.filter((word) => shown.test(word));
    const count = (letter: string) => fitting.filter((word) => word.includes(letter)).length;

    const [letter] = [...'abcdefghijklmnopqrstuvwxyz']
      .filter((candidate) => !tried.has(candidate))
      .sort((first, second) => count(second) - count(first));

    if (!letter) return;
    tried.add(letter);
    await table.press(new RegExp(`^${letter}$`, 'i'));
  },
};

export const calculator: Player = {
  pace: 1_000,
  patience: 80,
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const sum = /(\d+) ([+−×÷]) (\d+)/.exec(await table.text());
    if (!sum) return;
    const [first, second] = [Number(sum[1]), Number(sum[3])];

    const results: Record<string, number> = {
      '+': first + second,
      '÷': first / second,
      '×': first * second,
      '−': first - second,
    };

    await table.type(String(results[sum[2] ?? '']));
  },
};

export const typist: Player = {
  pace: 300,
  patience: 60,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const sentence = table.stage.locator('p .visuallyHidden').first();
    if ((await sentence.count()) > 0) await table.type(await sentence.innerText());
  },
};

export const ropePuller: Player = {
  pace: 300,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(ONWARDS)) return;
    const word = table.stage.locator('[aria-label^="Word to type"]').first();
    if ((await word.count()) === 0) return;
    await table.type((await word.getAttribute('aria-label'))?.split(': ')[1] ?? '');
  },
};

/** Halves what is left each time. */
export const numberGuesser: Player = {
  patience: 20,
  takeTurn: async (table) => {
    const range = /between (\d+) and (\d+)/i.exec(await table.text());
    if (range) await table.type(String(Math.floor((Number(range[1]) + Number(range[2])) / 2)));
  },
};

const FIRST_WORDS = ['crane', 'slate', 'mount', 'pilot', 'bread', 'fudge', 'ghost', 'whisk'];

export const wordGuesser: Player = {
  pace: 900,
  patience: 60,
  takeTurn: async (table: Table, turn) => {
    if (await table.press(ONWARDS)) return;
    await table.page.keyboard.type(FIRST_WORDS[turn % FIRST_WORDS.length] ?? 'crane');
    await table.pressKey('Enter');
  },
};

/** For quizzes whose answers are not in a list: clicks and lets the time run out now and then. */
export const guesser: Player = { pace: 900, takeTurn: trySomething };
