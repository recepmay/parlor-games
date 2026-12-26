// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import RuleExample from './rule-example';
import { RULE_EXAMPLE_STUB } from './rule-example.stubs';

describe('RuleExample', () => {
  it('shows a board with each sentence, without accessibility violations', async () => {
    const { container } = render(<RuleExample {...RULE_EXAMPLE_STUB} />);
    const steps = screen.getAllByRole('listitem');
    expect(steps.map((step) => step.querySelectorAll('span').length)).toEqual([4, 4]);
    expect(steps[1]).toHaveTextContent('Both turn black.');
    expect(await axe(container)).toHaveNoViolations();
  });
});
