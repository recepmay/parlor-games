/** The first letter of a name, for a round picture. Counts an emoji as one letter. */
export function initialOf(name: string): string {
  return ([...name.trim()][0] ?? '?').toUpperCase();
}

export function levenshtein(firstText: string, secondText: string): number {
  if (firstText === secondText) return 0;
  if (!firstText.length) return secondText.length;
  if (!secondText.length) return firstText.length;
  let previous = Array.from({ length: secondText.length + 1 }, (_, index) => index);
  for (let index = 1; index <= firstText.length; index++) {
    const current = [index];
    for (let secondIndex = 1; secondIndex <= secondText.length; secondIndex++) {
      const cost = firstText[index - 1] === secondText[secondIndex - 1] ? 0 : 1;
      current[secondIndex] = Math.min(
        (current[secondIndex - 1] as number) + 1,
        (previous[secondIndex] as number) + 1,
        (previous[secondIndex - 1] as number) + cost
      );
    }
    previous = current;
  }
  return previous[secondText.length] as number;
}

export function matchesAnswer(guess: string, answers: readonly string[]): boolean {
  const group = normalizeText(guess);
  if (!group) return false;
  return answers.some((answer) => {
    const normalizedAnswer = normalizeText(answer);
    return (
      normalizedAnswer === group ||
      levenshtein(normalizedAnswer, group) <= typoTolerance(normalizedAnswer.length)
    );
  });
}

/** Lowercase, strip accents and everything that is not a letter or digit. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

/** Allowed typos grow with the length of the answer: short words must be exact. */
export function typoTolerance(answerLength: number): number {
  if (answerLength <= 4) return 0;
  if (answerLength <= 9) return 1;
  return 2;
}
