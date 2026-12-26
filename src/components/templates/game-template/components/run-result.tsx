import type { RunAward } from '@/libraries/hooks/game/use-run-rewards';
import type { RoomController } from '@/libraries/hooks/online/use-room-session';
import type { TableScore } from '@/libraries/utilities/progress/table-score';
import type { GameResult, Outcome } from '@/types/game';

import Icon from '@/components/atoms/icon/icon';
import StarRow from '@/components/atoms/star-row/star-row';
import ResultPanel, { type ResultAction } from '@/components/molecules/result-panel/result-panel';
import { useT } from '@/libraries/contexts/i18n-context';
import { MAX_STARS } from '@/libraries/utilities/progress/stars';

import styles from '../game-template.module.scss';
import { useRoomActions } from '../hooks/use-room-actions';

export interface RunResultProps {
  award: null | RunAward;
  headline: string;
  /** A new level or achievement. The toast shows it, and here it is said for screen readers. */
  milestone?: string;
  moreActions: readonly ResultAction[];
  /** Left out when a run can be played only once. */
  onPlayAgain?: () => void;
  result: GameResult;
  room?: RoomController;
  /** The score of the evening, between two people at this device. */
  standing?: TableScore;
  tone: Outcome;
}

/** How the match ended, and what can be done next. */
function RunResult({
  award,
  headline,
  milestone,
  moreActions,
  onPlayAgain,
  result,
  room,
  standing,
  tone,
}: RunResultProps) {
  const { t } = useT();
  const { backAction, waitingLabel } = useRoomActions(room);

  const standingLine =
    standing &&
    t('tableScore.line', {
      names: standing.names
        .map((name, position) =>
          t('tableScore.entry', { count: standing.wins[position] ?? 0, name })
        )
        .join(', '),
    });

  return (
    <ResultPanel
      backAction={backAction}
      extra={
        <>
          {award?.stars && (
            <StarRow
              className={styles.stars}
              count={award.stars.now}
              earlierCount={award.stars.earlier}
              label={t('stars.count', { count: award.stars.now, total: MAX_STARS })}
              size={20}
            />
          )}

          {award && award.gained > 0 && (
            <span className={styles.points}>
              <Icon name="trophy" size={18} />

              <span aria-hidden="true">{t('points.gainedShort', { count: award.gained })}</span>

              <span className="visuallyHidden">{t('points.gained', { count: award.gained })}</span>
            </span>
          )}

          {milestone && <span className="visuallyHidden">{milestone}</span>}
        </>
      }
      headline={headline}
      moreActions={moreActions}
      onPlayAgain={onPlayAgain}
      outcome={tone}
      playAgainLabel={t('game.playAgain')}
      summary={[result.summary, standingLine].filter(Boolean).join(' ')}
      waitingLabel={waitingLabel}
    />
  );
}

RunResult.displayName = 'RunResult';

export default RunResult;
