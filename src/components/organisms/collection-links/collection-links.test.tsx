// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { COLLECTION_SLUGS } from '@/libraries/constants/collections';

import CollectionLinks from './collection-links';

describe('CollectionLinks', () => {
  it('links to the other collections, without accessibility violations', async () => {
    const { container } = render(<CollectionLinks current="word-games" />);

    expect(screen.getAllByRole('link')).toHaveLength(COLLECTION_SLUGS.length - 1);
    expect(screen.queryByRole('link', { name: 'Word games' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
