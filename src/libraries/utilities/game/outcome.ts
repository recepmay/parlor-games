import type { Outcome } from '@/types/game';

/** How a match that is decided by points ended for you. */
export const compareScores = (you: number, cpu: number): Outcome =>
  you === cpu ? 'draw' : you > cpu ? 'win' : 'lose';

/** Who is ahead, in the words that a status line and a score board use for their colours. */
export const leadOf = (you: number, cpu: number): 'cpu' | 'neutral' | 'you' =>
  you === cpu ? 'neutral' : you > cpu ? 'you' : 'cpu';
