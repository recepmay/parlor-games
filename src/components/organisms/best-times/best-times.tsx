'use client';

import type { TimedRun } from '@/libraries/utilities/progress/best-times';

import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredChanges } from '@/libraries/hooks/browser/use-stored-text';
import { formatClock } from '@/libraries/utilities/game/clock';
import { bestTimesOf } from '@/libraries/utilities/progress/best-times';

export type BestTimesProps = Omit<TimedRun, 'gridSize'> & {
  className?: string;
};

/** The best time on this level, or one for each grid size that was solved. */
function BestTimes({ className, level, slug }: BestTimesProps) {
  const { t } = useT();
  // Read again when a run ends, or when results arrive from the account.
  useStoredChanges();
  const times = bestTimesOf({ level, slug });
  if (times.length === 0) return null;

  const [first] = times;

  return (
    <p className={className}>
      {first?.gridSize === undefined
        ? t('bestTime.one', { time: formatClock(first?.seconds ?? 0) })
        : t('bestTime.many', {
            times: times
              .map(({ gridSize = 0, seconds }) =>
                t('bestTime.entry', { size: gridSize, time: formatClock(seconds) })
              )
              .join(', '),
          })}
    </p>
  );
}

BestTimes.displayName = 'BestTimes';

export default BestTimes;
