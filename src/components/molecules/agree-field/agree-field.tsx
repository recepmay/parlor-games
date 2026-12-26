'use client';

import Link from 'next/link';
import { useId } from 'react';

import { LOWEST_AGE } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './agree-field.module.scss';

export interface AgreeFieldProps {
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
  problem?: null | string;
}

/** The age, and the privacy text. Nobody has an account without this. Its name in a form is `agree`. */
function AgreeField({ isChecked, onChange, problem }: AgreeFieldProps) {
  const { t } = useT();
  const fieldId = useId();
  const noteId = useId();

  return (
    <div className={styles.root}>
      <input
        aria-describedby={problem ? noteId : undefined}
        aria-invalid={Boolean(problem)}
        checked={isChecked}
        id={fieldId}
        name="agree"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />

      <label htmlFor={fieldId}>{t('account.agree', { age: LOWEST_AGE })}</label>

      <Link className={styles.link} href="/about/#privacy" target="_blank">
        {t('account.privacyLink')}
      </Link>

      {problem && (
        <p className={styles.problem} id={noteId}>
          {problem}
        </p>
      )}
    </div>
  );
}

AgreeField.displayName = 'AgreeField';

export default AgreeField;
