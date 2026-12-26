import classNames from 'classnames';

import styles from './activity-calendar.module.scss';

export interface ActivityCalendarProps {
  /** How many games were played on a day. */
  countOf: (dayKey: string) => number;
  /** The whole calendar in one sentence, for those who cannot see it. Already translated. */
  label: string;
  /** What to show when the pointer is on a day. Already translated. */
  titleOf: (dayKey: string) => string;
  weeks: readonly (readonly string[])[];
}

/** From how many games on a day the next darker shade is used. */
const SHADES = [
  { className: styles.many, from: 10 },
  { className: styles.several, from: 4 },
  { className: styles.few, from: 1 },
];

const shadeFor = (count: number) => SHADES.find(({ from }) => count >= from)?.className;

/** A column for each week and a square for each day: the more was played, the stronger the colour. */
function ActivityCalendar({ countOf, label, titleOf, weeks }: ActivityCalendarProps) {
  return (
    <div aria-label={label} className={styles.root} role="img">
      {weeks.map((dayKeys) => (
        <div className={styles.week} key={dayKeys[0]}>
          {dayKeys.map((dayKey) => (
            <span
              className={classNames(styles.day, shadeFor(countOf(dayKey)))}
              key={dayKey}
              title={titleOf(dayKey)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

ActivityCalendar.displayName = 'ActivityCalendar';

export default ActivityCalendar;
