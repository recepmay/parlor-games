import type { NewPasswordFieldProps } from './new-password-field';

export const NEW_PASSWORD_FIELD_STUB: Omit<NewPasswordFieldProps, 'onChange' | 'onProblem'> = {
  about: ['Ada', 'ada@example.com'],
  label: 'Password',
  value: '',
};
