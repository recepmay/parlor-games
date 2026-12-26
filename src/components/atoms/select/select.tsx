'use client';

import { useId } from 'react';

import ControlField, { type ControlLayout } from '@/components/atoms/control-field/control-field';
import Icon from '@/components/atoms/icon/icon';

import styles from './select.module.scss';

export interface SelectOption<T extends string> {
  label: string;
  value: T;
}

export interface SelectProps<T extends string> {
  disabled?: boolean;
  label: string;
  labelHidden?: boolean;
  layout?: ControlLayout;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  value: T;
}

/** A labelled dropdown for choices that are too many or too long to sit side by side. */
function Select<T extends string>({
  disabled,
  label,
  labelHidden,
  layout,
  onChange,
  options,
  value,
}: SelectProps<T>) {
  const selectId = useId();

  const onSelectChange = (nextValue: string) => {
    const chosen = options.find((option) => option.value === nextValue);
    if (chosen) onChange(chosen.value);
  };

  return (
    <ControlField htmlFor={selectId} label={label} labelHidden={labelHidden} layout={layout}>
      <div className={styles.field}>
        <select
          className={styles.select}
          disabled={disabled}
          id={selectId}
          onChange={(event) => onSelectChange(event.target.value)}
          value={value}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <Icon className={styles.chevron} name="chevron" size={18} />
      </div>
    </ControlField>
  );
}

Select.displayName = 'Select';

export default Select;
