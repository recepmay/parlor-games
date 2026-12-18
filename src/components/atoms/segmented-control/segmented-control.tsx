'use client';

import classNames from 'classnames';
import { type KeyboardEvent, useId } from 'react';

import ControlField, { type ControlLayout } from '@/components/atoms/control-field/control-field';
import Select, { type SelectOption } from '@/components/atoms/select/select';

import styles from './segmented-control.module.scss';

export interface SegmentedControlProps<T extends string> {
  disabled?: boolean;
  label: string;
  layout?: ControlLayout;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  value: T;
}

/** Past this many options the choices share equal columns, so long names wrap instead of the track. */
const MAX_OPTIONS_IN_ONE_ROW = 3;

/** Past this many options a pill track cannot show every choice legibly, so a dropdown is used. */
const MAX_OPTIONS_AS_PILLS = 5;

/**
 * A single-choice radio group rendered as a pill track. Arrow keys move the selection.
 * With more than five options it renders as a dropdown instead.
 */
function SegmentedControl<T extends string>({
  disabled,
  label,
  layout = 'stacked',
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  const labelId = useId();
  const isDropdown = options.length > MAX_OPTIONS_AS_PILLS;
  const isCrowded = options.length > MAX_OPTIONS_IN_ONE_ROW;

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

  if (isDropdown) {
    return (
      <Select
        disabled={disabled}
        label={label}
        onChange={onChange}
        options={options}
        value={value}
      />
    );
  }

  return (
    <ControlField label={label} labelId={labelId} layout={layout}>
      <div
        aria-labelledby={labelId}
        className={classNames(
          styles.track,
          isCrowded && styles.crowded,
          layout === 'inline' && styles.inline
        )}
        role="radiogroup"
      >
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
    </ControlField>
  );
}

SegmentedControl.displayName = 'SegmentedControl';

export default SegmentedControl;
