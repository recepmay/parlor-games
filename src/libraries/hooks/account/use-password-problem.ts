'use client';

import { SHORTEST_PASSWORD } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import {
  isPasswordLongEnough,
  isPasswordShortEnough,
} from '@/libraries/utilities/account/account-form';
import { isEasyToGuess } from '@/libraries/utilities/account/password-quality';

/** What is wrong with a password that somebody chooses, in words. `about` is what others know of them. */
export function usePasswordProblem(about: readonly string[]) {
  const { t } = useT();

  return (password: string): string | undefined => {
    if (!isPasswordLongEnough(password))
      return t('account.errors.passwordShort', { count: SHORTEST_PASSWORD });

    if (!isPasswordShortEnough(password)) return t('account.errors.passwordLong');

    return isEasyToGuess(password, about) ? t('account.problems.passwordWeak') : undefined;
  };
}
