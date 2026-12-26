# Legal

Bentolino must not carry anything that somebody else owns and did not allow. Check every new name, picture, sound, text, package and data set against this page. This is a working rule, not legal advice.

## Names

The rules of a game are free for everybody. Its name often is not.

- Give a game a plain name of its own. Traditional names such as Checkers, Sudoku or Hangman are fine.
- Never use the name of a product in a slug, a title, a text or a picture, also not as "like …" or "also known as …". `src/locales/names.test.ts` fails for the best known ones. Add a name to its list when you meet another.
- Search the web and a trademark register for a name before you use it. When something with that name exists already, take a plain description instead, such as Typing Race or Table Hockey.
- Quizzes may name brands, films and people, because the question is about them. Show no logo, poster, film still or portrait, and do not make it look as if they take part.

## Look

- Draw your own characters, boards and colours. A game must not be taken for the original at a glance: other figures, another layout, another palette.
- Names, one-line descriptions, characters and scenes must be our own. Do not translate or rephrase those of another site.
- Do not copy levels, mazes, cards or rule texts. Make them with code, or write them yourself.

## Accounts and personal data

- Keep as little as possible: the email address, the name, the picture, the photo and the results. Whoever wants to keep more adds it to the privacy text in `about` first, and to `delete_own_account` when it is not removed by itself.
- Nobody has an account without having said to be 16 or older. Do not make a way around that.
- What one person uploads is not shown to others. Showing it needs a way to report and remove it first.
- Data of people never goes into statistics, messages of errors or tests.

## Data, photos and sounds

- Use facts, public domain sources, or sources whose licence allows use on a public website. Write down where it came from in the README and in `scripts/generate-data.mjs`.
- Find out where a list really comes from, not only which licence its package carries. A free licence on a copied list protects nobody. That is why the words of Five Letters come from ENABLE, whose makers gave it to the public domain.
- Do not copy question lists, clues or puzzles from other sites or books.
- Photos only come from Wikimedia Commons, and show their maker and licence.
- Never quote song lyrics, or film and book text longer than a title.

## Packages

- Allowed: MIT, ISC, BSD, Apache-2.0, OFL. The build stops at any other licence. Read that licence before you add it to `scripts/build-notices.mjs`.
- GPL and AGPL do not fit a closed project. Data under ODbL has to stay available under ODbL, as `countries.json` is.

## People

- Send nothing that tells who a visitor is. The About page has to say what is sent, to whom and why, so change it together with the code.
- No cookies and no trackers without a question for consent first.
- People who do not know each other can only send reactions. Free text between strangers needs somebody who watches over it.
