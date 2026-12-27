'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  type Board,
  createBoard,
  type Direction,
  isSolved,
  moveTile,
  SIZE,
  slide,
} from './fifteen-puzzle.logic';
import styles from './fifteen-puzzle.module.scss';

const KEY_DIRECTIONS: Record<string, Direction> = {
  a: 'left',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  d: 'right',
  s: 'down',
  w: 'up',
};

const FINISH_DELAY_MS = 500;

function FifteenPuzzle({ onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const start = useRunStart(progress, () => ({ board: createBoard(), moves: 0, seconds: 0 }));
  const [board, setBoard] = useState<Board>(start.board);
  const [moves, setMoves] = useState(start.moves);
  const solved = isSolved(board);
  const seconds = useStopwatch(moves > 0 && !solved, start.seconds);
  useKeepRun(progress, moves > start.moves && !solved ? { board, moves } : null, seconds);

  useEffect(() => {
    if (!solved) return;

    return later(
      () =>
        onFinish({
          outcome: 'win',
          seconds,
          summary: t('play.fifteenPuzzle.summary', { moves, time: formatClock(seconds) }),
        }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, seconds, onFinish, later, t]);

  const apply = (next: Board | null) => {
    if (!next || solved) return;
    setBoard(next);
    setMoves((current) => current + 1);
  };

  useWindowKey('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = KEY_DIRECTIONS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!direction) return;
    event.preventDefault();
    apply(slide(board, direction));
  });

  const status = solved
    ? { text: t('play.fifteenPuzzle.solved', { moves }), tone: 'you' as const }
    : { text: t('play.fifteenPuzzle.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.fifteenPuzzle.time'), neutral: true, score: formatClock(seconds) }}
        you={{ label: t('play.fifteenPuzzle.moves'), score: moves }}
      />

      <div
        aria-label={t('play.fifteenPuzzle.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': SIZE } as React.CSSProperties}
      >
        {board.map((tile, index) =>
          tile === 0 ? null : (
            <button
              aria-label={t('play.fifteenPuzzle.tile', { value: tile })}
              className={classNames(
                styles.tile,
                tile === index + 1 && styles.home,
                solved && styles.done
              )}
              disabled={solved}
              key={tile}
              onClick={() => apply(moveTile(board, index))}
              style={
                {
                  '--column': index % SIZE,
                  '--row': Math.floor(index / SIZE),
                } as React.CSSProperties
              }
              type="button"
            >
              <span aria-hidden="true">{tile}</span>
            </button>
          )
        )}
      </div>

      <p className={classNames(layout.hint, layout.keyboardHint)}>{t('play.fifteenPuzzle.keys')}</p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FifteenPuzzle.displayName = 'FifteenPuzzle';

export default FifteenPuzzle;
