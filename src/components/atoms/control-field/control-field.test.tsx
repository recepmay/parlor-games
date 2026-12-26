// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ControlField from './control-field';
import { CONTROL_FIELD_STUB } from './control-field.stubs';

describe('ControlField', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<ControlField {...CONTROL_FIELD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the label with its control', () => {
    render(<ControlField {...CONTROL_FIELD_STUB} />);

    expect(screen.getByText('Difficulty')).toBeInTheDocument();
    expect(screen.getByText('Control')).toBeInTheDocument();
  });

  it('names a form control when given the id of one', () => {
    render(
      <ControlField {...CONTROL_FIELD_STUB} htmlFor="size">
        <input id="size" />
      </ControlField>
    );

    expect(screen.getByLabelText('Difficulty')).toBeInTheDocument();
  });
});
