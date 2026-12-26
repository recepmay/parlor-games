import type { Level } from '@/types/game';

/**
 * "Race" rules, shared by every first-to-answer game:
 *  - Both sides answer the same question at the same time.
 *  - The first CORRECT answer wins the round.
 *  - A wrong answer locks that side out (unless the game allows retries).
 *  - If both are locked out, or time runs out, nobody scores.
 * This reducer is pure so the rules can be unit-tested without React.
 */

export type RaceAction =
  | { correct: boolean; lockout: boolean; type: 'you' }
  | { correct: boolean; type: 'cpu' }
  | { rounds: number; type: 'next' }
  | { type: 'timeout' };

export interface RaceState {
  cpuLocked: boolean;
  round: number;
  scores: { cpu: number; you: number };
  status: RaceStatus;
  winner: null | RoundWinner;
  wrongGuesses: number;
  youLocked: boolean;
}

export type RaceStatus = 'finished' | 'playing' | 'resolved';

export type RoundWinner = 'cpu' | 'none' | 'you';

export const initialRaceState: RaceState = {
  cpuLocked: false,
  round: 0,
  scores: { cpu: 0, you: 0 },
  status: 'playing',
  winner: null,
  wrongGuesses: 0,
  youLocked: false,
};

export interface RaceProfile {
  /** Probability the CPU's answer is right when it gives one. */
  accuracy: number;
  maxMs: number;
  minMs: number;
}

export function raceReducer(state: RaceState, action: RaceAction): RaceState {
  switch (action.type) {
    case 'cpu': {
      if (state.status !== 'playing' || state.cpuLocked) return state;
      if (action.correct) return resolve(state, 'cpu');
      const locked = { ...state, cpuLocked: true };

      return state.youLocked ? resolve(locked, 'none') : locked;
    }

    case 'next': {
      if (state.status !== 'resolved') return state;
      if (state.round + 1 >= action.rounds) return { ...state, status: 'finished' };

      return {
        ...state,
        cpuLocked: false,
        round: state.round + 1,
        status: 'playing',
        winner: null,
        wrongGuesses: 0,
        youLocked: false,
      };
    }

    case 'timeout':
      return state.status === 'playing' ? resolve(state, 'none') : state;

    case 'you': {
      if (state.status !== 'playing') return state;
      if (action.lockout && state.youLocked) return state;
      if (action.correct) return resolve(state, 'you');
      if (!action.lockout) return { ...state, wrongGuesses: state.wrongGuesses + 1 };
      const locked = { ...state, wrongGuesses: state.wrongGuesses + 1, youLocked: true };

      return state.cpuLocked ? resolve(locked, 'none') : locked;
    }
  }
}

function resolve(state: RaceState, winner: RoundWinner): RaceState {
  return {
    ...state,
    scores: {
      cpu: state.scores.cpu + (winner === 'cpu' ? 1 : 0),
      you: state.scores.you + (winner === 'you' ? 1 : 0),
    },
    status: 'resolved',
    winner,
  };
}

export const RACE_PROFILES: Record<Level, RaceProfile> = {
  easy: { accuracy: 0.6, maxMs: 13000, minMs: 7000 },
  hard: { accuracy: 0.93, maxMs: 6000, minMs: 2500 },
  medium: { accuracy: 0.8, maxMs: 9000, minMs: 4500 },
  veryEasy: { accuracy: 0.45, maxMs: 16000, minMs: 9000 },
  veryHard: { accuracy: 0.97, maxMs: 4000, minMs: 1800 },
};
