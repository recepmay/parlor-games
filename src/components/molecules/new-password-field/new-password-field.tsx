'use client';

import FormField from '@/components/molecules/form-field/form-field';
import { SHORTEST_PASSWORD } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { usePasswordProblem } from '@/libraries/hooks/account/use-password-problem';

export interface NewPasswordFieldProps {
  /** What others know about the person, such as the name. It does not make a good password. */
  about: readonly string[];
  label: string;
  onChange: (password: string) => void;
  onProblem: (problem?: string) => void;
  problem?: string;
  value: string;
}

/** Where somebody chooses a password. It says at once when that is good, and afterwards when not. */
function NewPasswordField({
  about,
  label,
  onChange,
  onProblem,
  problem,
  value,
}: NewPasswordFieldProps) {
  const { t } = useT();
  const findProblem = usePasswordProblem(about);
  const isGood = findProblem(value) === undefined;

  return (
    <FormField
      autoComplete="new-password"
      hint={
        isGood ? t('account.passwordGood') : t('account.passwordHint', { count: SHORTEST_PASSWORD })
      }
      id="new-password"
      isGood={isGood}
      label={label}
      minLength={SHORTEST_PASSWORD}
      name="password"
      onBlur={() => onProblem(value ? findProblem(value) : undefined)}
      onChange={(password) => {
        onProblem();
        onChange(password);
      }}
      problem={problem}
      required
      type="password"
      value={value}
    />
  );
}

NewPasswordField.displayName = 'NewPasswordField';

export default NewPasswordField;
