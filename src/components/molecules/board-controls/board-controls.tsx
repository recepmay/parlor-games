'use client';

import type { BoardControls as BoardControlsState } from '@/libraries/hooks/game/use-board-position';

import IconButton from '@/components/atoms/icon-button/icon-button';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import layout from '@/styles/layout.module.scss';

import styles from './board-controls.module.scss';

export interface BoardControlsProps extends BoardControlsState {
  /** False when somebody elsewhere plays along: their screen cannot be turned back. */
  isTakingBackAllowed?: boolean;
  /** Called after a move was taken back, for a game that has to let go of a selected piece. */
  onTakenBack?: () => void;
}

/**
 * One row below a board. During the game it takes back the last move made on this device, together
 * with the answer of the computer. Afterwards it walks through the game, move by move.
 */
function BoardControls({
  canTakeBack,
  isTakingBackAllowed = true,
  onTakenBack,
  review,
  takeBack,
}: BoardControlsProps) {
  const { t } = useT();

  const press = () => {
    takeBack();
    onTakenBack?.();
  };

  if (review) {
    const { advice, hasAdvice, move, moveCount, showMove, toggleAdvice } = review;

    return (
      <div
        aria-label={t('review.label')}
        className={layout.actionSlot}
        // The frame around the game keeps the result out of the way meanwhile.
        data-reviewing={move < moveCount || undefined}
        role="group"
      >
        <IconButton
          icon="back"
          isDisabled={move === 0}
          label={t('review.earlier')}
          onPress={() => showMove(move - 1)}
        />

        <p aria-live="polite" className={styles.place}>
          {advice ? t(`review.${advice}`) : t('review.place', { count: moveCount, move })}
        </p>

        <IconButton
          icon="next"
          isDisabled={move === moveCount}
          label={t('review.later')}
          onPress={() => showMove(move + 1)}
        />

        {hasAdvice && (
          <IconButton
            icon="hint"
            isDisabled={move === moveCount}
            isPressed={advice !== null}
            label={t('review.advice')}
            onPress={toggleAdvice}
          />
        )}
      </div>
    );
  }

  return (
    <div className={layout.actionSlot}>
      {isTakingBackAllowed && (
        <Button disabled={!canTakeBack} icon="undo" onClick={press} size="sm" variant="secondary">
          {t('common.takeBack')}
        </Button>
      )}
    </div>
  );
}

BoardControls.displayName = 'BoardControls';

export default BoardControls;
