import { describe, expect, it } from 'vitest';

import { COLLECTION_SLUGS } from '@/libraries/constants/collections';
import { GAME_SLUGS } from '@/libraries/constants/games';

import { collectionMetadata, gameMetadata } from './page-metadata';

/** About what a search engine shows before it cuts a text off. */
const LONGEST_TITLE = 70;
const LONGEST_DESCRIPTION = 200;

describe('gameMetadata', () => {
  it('says what kind of game it is and how it can be played', () => {
    expect(gameMetadata('kings')).toMatchObject({
      description:
        'One king in every row, column and colour. Play alone. Free in your browser, no account.',
      title: 'Kings: free online brain game',
    });
    expect(gameMetadata('four-in-a-row').description).toContain('against the computer');
  });

  it('gives every game a share picture of its own', () => {
    expect(JSON.stringify(gameMetadata('kings').openGraph)).toContain('/share/kings.png');
  });
});

describe('all pages', () => {
  const pages = [...GAME_SLUGS.map(gameMetadata), ...COLLECTION_SLUGS.map(collectionMetadata)];

  it('have a title and a description that no other page has', () => {
    expect(new Set(pages.map(({ title }) => title)).size).toBe(pages.length);
    expect(new Set(pages.map(({ description }) => description)).size).toBe(pages.length);
  });

  it('keep to what fits in a search result', () => {
    for (const { description, title } of pages) {
      expect(String(title).length, String(title)).toBeLessThanOrEqual(LONGEST_TITLE);
      expect(String(description).length, String(title)).toBeLessThanOrEqual(LONGEST_DESCRIPTION);
    }
  });
});
