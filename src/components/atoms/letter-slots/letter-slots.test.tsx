// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import LetterSlots from './letter-slots';
import { LETTER_SLOTS_STUB } from './letter-slots.stubs';

describe('LetterSlots', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<LetterSlots {...LETTER_SLOTS_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('names the hidden word for assistive technology', () => {
    render(<LetterSlots {...LETTER_SLOTS_STUB} />);

    expect(screen.getByRole('img', { name: LETTER_SLOTS_STUB.label })).toBeInTheDocument();
  });
});
