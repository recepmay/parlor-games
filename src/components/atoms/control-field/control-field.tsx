import type { ReactNode } from 'react';

import classNames from 'classnames';

import styles from './control-field.module.scss';

export interface ControlFieldProps {
  children: ReactNode;
  /** The id of the form control this label names. Leave out for a group, which uses `labelId`. */
  htmlFor?: string;
  label: string;
  /** Keeps the label for screen readers only, when the control explains itself. */
  labelHidden?: boolean;
  /** The id a group refers to through `aria-labelledby`. */
  labelId?: string;
  layout?: ControlLayout;
}

/** `stacked` puts the label above a full-width control; `inline` puts it beside a compact one. */
export type ControlLayout = 'inline' | 'stacked';

/** A visible label with the control it names, laid out the same way for every setting. */
function ControlField({
  children,
  htmlFor,
  label,
  labelHidden = false,
  labelId,
  layout = 'stacked',
}: ControlFieldProps) {
  return (
    <div className={classNames(styles.root, layout === 'inline' && styles.inline)}>
      {htmlFor ? (
        <label
          className={classNames(styles.label, labelHidden && 'visuallyHidden')}
          htmlFor={htmlFor}
        >
          {label}
        </label>
      ) : (
        <span className={styles.label} id={labelId}>
          {label}
        </span>
      )}

      {children}
    </div>
  );
}

ControlField.displayName = 'ControlField';

export default ControlField;
