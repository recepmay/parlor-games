// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import RuleList from './rule-list';
import { RULE_LIST_STUB } from './rule-list.stubs';

describe('RuleList', () => {
  it('lists the rules and the note, without accessibility violations', async () => {
    const { container } = render(<RuleList {...RULE_LIST_STUB} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText(/The first player changes/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
