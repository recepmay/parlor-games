// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import NewPasswordField from './new-password-field';
import { NEW_PASSWORD_FIELD_STUB } from './new-password-field.stubs';

function Example() {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string>();

  return (
    <NewPasswordField
      {...NEW_PASSWORD_FIELD_STUB}
      onChange={setValue}
      onProblem={setProblem}
      problem={problem}
      value={value}
    />
  );
}

const type = (value: string) => {
  const field = screen.getByLabelText('Password');
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

describe('NewPasswordField', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Example />, { wrapper: I18nProvider });
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('says what is wrong once somebody is done, and at once when it is good', () => {
    render(<Example />, { wrapper: I18nProvider });
    type('');
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'false');
    type('short');
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'shorter' } });
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'false');
    type('ada1234567');
    expect(screen.getByText(/too easy to guess/)).toBeInTheDocument();
    type('four words in a row');
    expect(screen.getByText('This is a good password.')).toBeInTheDocument();
  });
});
