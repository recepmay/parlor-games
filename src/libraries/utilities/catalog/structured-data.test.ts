import { describe, expect, it } from 'vitest';

import { gamesOfCollection } from '@/libraries/constants/collections';

import { collectionData, gameData } from './structured-data';

const graphOf = (data: object) =>
  (data as { '@graph': { itemListElement: unknown[]; playMode: string[] }[] })['@graph'];

describe('gameData', () => {
  it('describes a free game that runs in the browser', () => {
    expect(graphOf(gameData('kings'))[0]).toMatchObject({
      '@type': ['VideoGame', 'WebApplication'],
      isAccessibleForFree: true,
      name: 'Kings',
      playMode: ['SinglePlayer'],
    });
  });

  it('knows a game that can be played with others', () => {
    expect(graphOf(gameData('four-in-a-row'))[0]?.playMode).toContain('MultiPlayer');
  });

  it('leads from the start through the collection to the game', () => {
    expect(graphOf(gameData('kings'))[1]?.itemListElement).toMatchObject([
      { name: 'Bentolino', position: 1 },
      { name: 'Brain games', position: 2 },
      { name: 'Kings', position: 3 },
    ]);
  });
});

describe('collectionData', () => {
  it('lists every game on the page', () => {
    expect(graphOf(collectionData('word-games'))[0]?.itemListElement).toHaveLength(
      gamesOfCollection('word-games').length
    );
  });
});
