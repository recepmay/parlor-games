'use client';

import classNames from 'classnames';
import { type KeyboardEvent, useId } from 'react';

import styles from './segmented-control.module.scss';

export interface SegmentedControlProps<T extends string> {
  disabled?: boolean;
  label: string;
  onChange: (value: T) => void;
  options: readonly Option<T>[];
  value: T;
}

interface Option<T extends string> {
  label: string;
  value: T;
}

/** A single-choice radio group rendered as a pill track. Arrow keys move the selection. */
function SegmentedControl<T extends string>({
  disabled,
  label,
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  const labelId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    if (next) onChange(next.value);
  };

  return (
    <div className={styles.root}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>
      <div aria-labelledby={labelId} className={styles.track} role="radiogroup">
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button
              aria-checked={selected}
              className={classNames(styles.option, selected && styles.selected)}
              disabled={disabled}
              key={option.value}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              role="radio"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

SegmentedControl.displayName = 'SegmentedControl';

export default SegmentedControl;
