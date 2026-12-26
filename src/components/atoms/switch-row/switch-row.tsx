import styles from './switch-row.module.scss';

export interface SwitchRowProps {
  /** What changes. Already translated. */
  hint?: string;
  /** True when something else already decides, which the hint explains. */
  isDisabled?: boolean;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean, element: HTMLElement) => void;
}

/** A setting that is on or off, as one line that can be pressed everywhere. */
function SwitchRow({ hint, isDisabled = false, isOn, label, onChange }: SwitchRowProps) {
  return (
    <button
      aria-checked={isOn}
      className={styles.root}
      disabled={isDisabled}
      onClick={(event) => onChange(!isOn, event.currentTarget)}
      role="switch"
      type="button"
    >
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>

        {hint && <span className={styles.hint}>{hint}</span>}
      </span>

      <span aria-hidden="true" className={styles.track} />
    </button>
  );
}

SwitchRow.displayName = 'SwitchRow';

export default SwitchRow;
