import styles from './range-field.module.scss';

export interface RangeFieldProps {
  disabled?: boolean;
  /** Keeps the label for assistive technology but does not show it. */
  hideLabel?: boolean;
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}

/** A labelled slider, one look for every game that asks for an angle, a power or a bid. */
function RangeField({
  disabled,
  hideLabel = false,
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: RangeFieldProps) {
  return (
    <label className={styles.root}>
      <span className={hideLabel ? 'visuallyHidden' : styles.label}>{label}</span>

      <input
        className={styles.input}
        disabled={disabled}
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}

RangeField.displayName = 'RangeField';

export default RangeField;
