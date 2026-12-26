// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import FormField from './form-field';
import { FORM_FIELD_STUB } from './form-field.stubs';

const renderField = (problem?: string) =>
  render(
    <I18nProvider>
      <FormField {...FORM_FIELD_STUB} problem={problem} />
    </I18nProvider>
  );

describe('FormField', () => {
  it('explains itself, without accessibility violations', async () => {
    const { container } = renderField();
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('At least 8 characters.');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('says what is wrong instead of the hint', () => {
    renderField('Use at least 8 characters.');
    const field = screen.getByLabelText('Password');
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription('Use at least 8 characters.');
    expect(screen.queryByText('At least 8 characters.')).toBeNull();
  });

  it('shows and hides a password', () => {
    renderField();
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });
});
