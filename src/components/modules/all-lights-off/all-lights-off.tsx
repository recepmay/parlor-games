'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  type Board,
  createBoard,
  findHint,
  isSolved,
  press,
  SETUPS,
  SIZE,
} from './all-lights-off.logic';
import styles from './all-lights-off.module.scss';

const FINISH_DELAY_MS = 600;

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

function AllLightsOff({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();

  const start = useRunStart(progress, () => ({
    board: createBoard(SETUPS[difficulty].presses),
    hints: 0,
    moves: 0,
  }));

  const [board, setBoard] = useState<Board>(start.board);
  const [moves, setMoves] = useState(start.moves);
  const [hints, setHints] = useState(start.hints);
  const [hinted, setHinted] = useState<null | number>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const solved = isSolved(board);
  const isUnderWay = !solved && (moves > start.moves || hints > start.hints);
  useKeepRun(progress, isUnderWay ? { board, hints, moves } : null);
  const lit = board.filter(Boolean).length;

  useEffect(() => {
    if (!solved) return;

    return later(
      () =>
        onFinish({
          isAssisted: hints > 0,
          outcome: 'win',
          summary: t('play.allLightsOff.summary', { hints, moves }),
        }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, hints, onFinish, later, t]);

  const toggle = (index: number) => {
    if (solved) return;
    setBoard((current) => press(current, index));
    setMoves((current) => current + 1);
    setHinted(null);
  };

  const showHint = () => {
    const cell = findHint(board);
    if (cell === null || solved) return;
    setHints((current) => current + 1);
    setHinted(cell);
  };

  const moveFocus = (index: number, key: string) => {
    const step = ARROW_STEPS[key];
    if (!step) return;
    const row = Math.min(SIZE - 1, Math.max(0, Math.floor(index / SIZE) + step[0]));
    const column = Math.min(SIZE - 1, Math.max(0, (index % SIZE) + step[1]));
    cellRefs.current[row * SIZE + column]?.focus();
  };

  const status = solved
    ? { text: t('play.allLightsOff.solved', { moves }), tone: 'you' as const }
    : { text: t('play.allLightsOff.prompt', { count: lit }), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.allLightsOff.lit'), neutral: true, score: lit }}
        you={{ label: t('play.allLightsOff.moves'), score: moves }}
      />

      <div
        aria-label={t('play.allLightsOff.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': SIZE } as React.CSSProperties}
      >
        {board.map((isOn, index) => (
          <button
            aria-label={t('play.allLightsOff.cell', {
              column: (index % SIZE) + 1,
              row: Math.floor(index / SIZE) + 1,
              state: isOn ? t('play.allLightsOff.on') : t('play.allLightsOff.off'),
            })}
            aria-pressed={isOn}
            className={classNames(
              styles.light,
              isOn && styles.on,
              hinted === index && styles.hinted
            )}
            disabled={solved}
            key={index}
            onClick={() => toggle(index)}
            onKeyDown={(event) => {
              if (!(event.key in ARROW_STEPS)) return;
              event.preventDefault();
              moveFocus(index, event.key);
            }}
            ref={(element) => {
              cellRefs.current[index] = element;
            }}
            type="button"
          />
        ))}
      </div>

      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.allLightsOff.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

AllLightsOff.displayName = 'AllLightsOff';

export default AllLightsOff;
