import type { InputHTMLAttributes, Ref } from 'react';

import classNames from 'classnames';

import styles from './text-field.module.scss';

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'children' | 'className' | 'onChange' | 'size' | 'value'
> {
  /** Keeps the label for assistive technology but does not show it. */
  hideLabel?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** Marks the answer as refused, for example text that is not a number. */
  invalid?: boolean;
  label: string;
  onChange: (value: string) => void;
  /** `large` is for short answers such as a number: bigger, centred, in the display font. */
  size?: 'large' | 'regular';
  value: string;
  /** `compact` stops the field growing across the whole row. */
  width?: 'compact' | 'fill';
}

/** A labelled text box, one look for every answer the player types. */
function TextField({
  hideLabel = false,
  inputRef,
  invalid = false,
  label,
  onChange,
  size = 'regular',
  value,
  width = 'fill',
  ...rest
}: TextFieldProps) {
  return (
    <label
      className={classNames(
        styles.root,
        size === 'large' && styles.large,
        width === 'compact' && styles.compact
      )}
    >
      <span className={hideLabel ? 'visuallyHidden' : styles.label}>{label}</span>

      <input
        aria-invalid={invalid}
        className={styles.input}
        onChange={(event) => onChange(event.target.value)}
        ref={inputRef}
        type="text"
        value={value}
        {...rest}
      />
    </label>
  );
}

TextField.displayName = 'TextField';

export default TextField;
