import type { Difficulty } from '@/types/game';

import { chance, pick, weightedPick } from '@/libraries/utilities/game/random';

/** Kicks per side before sudden death. */
export const REGULATION_KICKS = 5;

/** The four corners of the goal. */
export const ZONES = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const;
export type Zone = (typeof ZONES)[number];

/** Which side kicks next, given how many kicks each has taken. A always kicks first in a pair. */
export function nextKicker(
  firstKicks: readonly boolean[],
  secondKicks: readonly boolean[]
): 'first' | 'second' {
  return firstKicks.length === secondKicks.length ? 'first' : 'second';
}

/**
 * Shootout rules for two sides, A (kicks first in every pair) and B.
 * `a` and `b` are the results of each kick taken so far (true = goal).
 *  - Each side takes 5 kicks, alternating.
 *  - It ends early once one side cannot be caught with the kicks it has left.
 *  - If level after 5 each, sudden death: whenever both sides have taken the same
 *    number of kicks and the scores differ, the leader wins.
 */
export function shootoutWinner(
  firstValue: readonly boolean[],
  secondValue: readonly boolean[]
): 'first' | 'second' | null {
  const goals = (kicks: readonly boolean[]) => kicks.filter(Boolean).length;
  const firstScore = goals(firstValue);
  const secondScore = goals(secondValue);

  if (firstValue.length < REGULATION_KICKS || secondValue.length < REGULATION_KICKS) {
    const leftA = REGULATION_KICKS - firstValue.length;
    const leftB = REGULATION_KICKS - secondValue.length;
    if (firstScore > secondScore + Math.max(0, leftB)) return 'first';
    if (secondScore > firstScore + Math.max(0, leftA)) return 'second';

    return null;
  }

  if (firstValue.length !== secondValue.length) return null; // sudden death: the pair is not complete yet
  if (firstScore === secondScore) return null;

  return firstScore > secondScore ? 'first' : 'second';
}

export const isSaved = (shot: Zone, dive: Zone) => shot === dive;

function frequencyWeights(history: readonly Zone[]): Record<Zone, number> {
  const weights = { bottomLeft: 1, bottomRight: 1, topLeft: 1, topRight: 1 } satisfies Record<
    Zone,
    number
  >;

  for (const zone of history) weights[zone] += 1.5;

  return weights;
}

/** How hard the CPU leans on your habits. */
const READ_STRENGTH: Record<Difficulty, number> = { easy: 0, hard: 0.85, medium: 0.5 };

/** CPU goalkeeper: dives toward the corner you have used most. */
export function chooseDive(yourShots: readonly Zone[], difficulty: Difficulty): Zone {
  if (yourShots.length === 0 || !chance(READ_STRENGTH[difficulty])) return pick(ZONES);
  const weights = frequencyWeights(yourShots);

  return weightedPick(ZONES, (zone) => weights[zone]);
}

/** CPU kicker: aims at the corner you have dived to least. */
export function chooseShot(yourDives: readonly Zone[], difficulty: Difficulty): Zone {
  if (yourDives.length === 0 || !chance(READ_STRENGTH[difficulty])) return pick(ZONES);
  const weights = frequencyWeights(yourDives);

  return weightedPick(ZONES, (zone) => 1 / (weights[zone] * weights[zone]));
}
