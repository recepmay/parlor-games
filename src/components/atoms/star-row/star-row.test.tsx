// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import StarRow from './star-row';

describe('StarRow', () => {
  it('says the number of stars, without accessibility violations', async () => {
    const { container } = render(<StarRow count={2} label="2 of 3 stars" />);

    expect(screen.getByRole('img', { name: '2 of 3 stars' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
