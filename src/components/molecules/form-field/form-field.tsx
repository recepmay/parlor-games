'use client';

import classNames from 'classnames';
import { useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react';

import Icon from '@/components/atoms/icon/icon';
import TextField, { type TextFieldProps } from '@/components/atoms/text-field/text-field';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './form-field.module.scss';

export interface FormFieldProps extends Omit<
  TextFieldProps,
  'aria-describedby' | 'inputRef' | 'invalid'
> {
  hint?: string;
  /** Nothing is wrong with it, and the hint says so. */
  isGood?: boolean;
  /** What is wrong with it. Takes the place of the hint. */
  problem?: null | string;
}

/**
 * A text box of a form, with help or a problem below it. A password can be shown, so that somebody
 * sees what they type.
 */
function FormField({
  hint,
  isGood = false,
  onChange,
  problem,
  type = 'text',
  value,
  ...fieldProps
}: FormFieldProps) {
  const { t } = useT();
  const noteId = useId();
  const [isShown, setIsShown] = useState(false);
  const isPassword = type === 'password';
  const note = problem || hint;
  const input = useRef<HTMLInputElement>(null);

  // Somebody, or their password manager, can be faster than the page. What is there already counts.
  const takeOver = useEffectEvent(() => {
    const typed = input.current?.value ?? '';
    if (typed !== value) onChange(typed);
  });

  useLayoutEffect(() => takeOver(), []);

  return (
    <div className={styles.root}>
      <div className={classNames(styles.box, isPassword && styles.withButton)}>
        <TextField
          aria-describedby={note ? noteId : undefined}
          autoCapitalize={isPassword ? 'none' : undefined}
          inputRef={input}
          invalid={Boolean(problem)}
          onChange={onChange}
          // A password that is shown is not for a spelling checker, which may send it elsewhere.
          spellCheck={isPassword ? false : undefined}
          type={isPassword && isShown ? 'text' : type}
          value={value}
          {...fieldProps}
        />

        {isPassword && (
          <button
            aria-label={t(isShown ? 'account.hidePassword' : 'account.showPassword')}
            className={styles.show}
            onClick={() => setIsShown(!isShown)}
            type="button"
          >
            <Icon name={isShown ? 'hide' : 'show'} size={20} />
          </button>
        )}
      </div>

      {note && (
        <p
          className={classNames(styles.note, problem ? styles.problem : isGood && styles.good)}
          id={noteId}
        >
          {note}
        </p>
      )}
    </div>
  );
}

FormField.displayName = 'FormField';

export default FormField;
