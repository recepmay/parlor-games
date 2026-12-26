import type { FormFieldProps } from './form-field';

export const FORM_FIELD_STUB: FormFieldProps = {
  hint: 'At least 8 characters.',
  label: 'Password',
  onChange: () => undefined,
  type: 'password',
  value: 'secret',
};
