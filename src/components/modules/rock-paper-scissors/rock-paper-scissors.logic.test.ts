import { describe, expect, it } from 'vitest';

import {
  chooseCpuMove,
  compareMoves,
  counterTo,
  type Move,
  MOVES,
} from './rock-paper-scissors.logic';

describe('rock paper scissors rules', () => {
  it('rock beats scissors, scissors beats paper, paper beats rock', () => {
    expect(compareMoves('rock', 'scissors')).toBe('first');
    expect(compareMoves('scissors', 'paper')).toBe('first');
    expect(compareMoves('paper', 'rock')).toBe('first');
    expect(compareMoves('scissors', 'rock')).toBe('second');
    expect(compareMoves('paper', 'scissors')).toBe('second');
    expect(compareMoves('rock', 'paper')).toBe('second');
  });

  it('draws on identical moves', () => {
    for (const move of MOVES) expect(compareMoves(move, move)).toBe('draw');
  });

  it('counterTo always wins', () => {
    for (const move of MOVES) expect(compareMoves(counterTo(move), move)).toBe('first');
  });

  it('the hard CPU exploits a predictable player', () => {
    const history: Move[] = Array(12).fill('rock');
    let cpuWins = 0;
    for (let index = 0; index < 200; index++)
      if (compareMoves(chooseCpuMove(history, 'hard'), 'rock') === 'first') cpuWins++;
    expect(cpuWins).toBeGreaterThan(120);
  });

  it('the easy CPU is unpredictable', () => {
    const history: Move[] = Array(12).fill('rock');
    let cpuWins = 0;
    for (let index = 0; index < 600; index++)
      if (compareMoves(chooseCpuMove(history, 'easy'), 'rock') === 'first') cpuWins++;
    expect(cpuWins).toBeGreaterThan(130);
    expect(cpuWins).toBeLessThan(270);
  });
});
