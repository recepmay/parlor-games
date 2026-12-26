import { describe, expect, it } from 'vitest';

import { createTranslator } from '@/libraries/utilities/text/translate';
import ui from '@/locales/en/ui.json';

import { createGame, SOLO_CLASSIC_GOAL } from './symbol-snap.logic';
import { summarise } from './symbol-snap.texts';

const { t } = createTranslator(ui);

function soloResult(score: number) {
  const game = createGame({ difficulty: 'medium', mode: 'classic', playerCount: 1, seed: 1 });
  const [player] = game.players;
  if (!player) throw new Error('A game has at least one player.');

  return summarise({ ...game, phase: 'finished', players: [{ ...player, score }] }, t, () => 'You');
}

describe('summarise', () => {
  it('counts a solo Classic Match as won only from the goal on', () => {
    expect(soloResult(SOLO_CLASSIC_GOAL).outcome).toBe('win');
    expect(soloResult(SOLO_CLASSIC_GOAL - 1).outcome).toBe('lose');
    expect(soloResult(0).outcome).toBe('lose');
  });
});
