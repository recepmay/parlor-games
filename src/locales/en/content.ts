import ballpark from './content/ballpark.json';
import catapult from './content/catapult.json';
import categories from './content/categories.json';
import emojiCinema from './content/emoji-cinema.json';
import fillTheWord from './content/fill-the-word.json';
import hangman from './content/hangman.json';
import lineUp from './content/line-up.json';
import oddOneOut from './content/odd-one-out.json';
import quickDraw from './content/quick-draw.json';
import topAnswer from './content/top-answer.json';
import triviaQuiz from './content/trivia-quiz.json';
import trueOrFalse from './content/true-or-false.json';
import whichIsMore from './content/which-is-more.json';
import wordHunt from './content/word-hunt.json';

/**
 * Game content for the English locale: questions, clues and word lists.
 * Kept apart from ui.json (interface labels) because it is data, not copy.
 * To add a language, create `src/locales/<code>/content/` with the same shape.
 */
export const content = {
  ballpark,
  catapult,
  categories,
  emojiCinema,
  fillTheWord,
  hangman,
  lineUp,
  oddOneOut,
  quickDraw,
  topAnswer,
  triviaQuiz,
  trueOrFalse,
  whichIsMore,
  wordHunt,
};
