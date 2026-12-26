'use client';

import classNames from 'classnames';
import { useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArrowButtons from '@/components/molecules/arrow-buttons/arrow-buttons';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  addRandomTile,
  type Board,
  BOARD_SIZE,
  type Direction,
  hasMoves,
  highestTile,
  move,
  newBoard,
  TARGET_TILE,
} from './number-merge.logic';
import styles from './number-merge.module.scss';
import { slideTiles, tilesFromBoard, withNewTile } from './number-merge.tiles';

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
};

const SWIPE_MIN_PX = 24;

function NumberMerge({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const start = useRunStart(progress, () => ({ board: newBoard(), score: 0 }));
  const [board, setBoard] = useState<Board>(start.board);
  const [tileSet, setTileSet] = useState(() => tilesFromBoard(board, 1));
  const [score, setScore] = useState(start.score);
  const [finished, setFinished] = useState(false);
  useKeepRun(progress, board !== start.board && !finished ? { board, score } : null);
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const target = TARGET_TILE[difficulty];

  const play = (direction: Direction) => {
    if (finished) return;
    const result = move(board, direction);
    if (!result.moved) return;
    const next = addRandomTile(result.board);
    setBoard(next);
    setTileSet((current) =>
      withNewTile(slideTiles(current.tiles, direction), result.board, next, current.nextId)
    );
    setScore((current) => current + result.gained);

    if (highestTile(next) >= target) {
      setFinished(true);
      onFinish({
        outcome: 'win',
        summary: t('play.numberMerge.reached', { tile: highestTile(next) }),
      });
    } else if (!hasMoves(next)) {
      setFinished(true);
      onFinish({
        outcome: 'lose',
        summary: t('play.numberMerge.stuck', { tile: highestTile(next) }),
      });
    }
  };

  useWindowKey('keydown', (event) => {
    const direction = KEY_DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault();
    play(direction);
  });

  const onPointerUp = (event: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_MIN_PX) return;
    if (Math.abs(deltaX) > Math.abs(deltaY)) play(deltaX > 0 ? 'right' : 'left');
    else play(deltaY > 0 ? 'down' : 'up');
  };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.numberMerge.target'), neutral: true, score: target }}
        middle={t('play.numberMerge.best', { tile: highestTile(board) })}
        you={{ label: t('common.you'), score }}
      />

      <div
        aria-label={t('play.numberMerge.boardLabel')}
        className={styles.board}
        onPointerDown={(event) => (swipeStart.current = { x: event.clientX, y: event.clientY })}
        onPointerUp={onPointerUp}
        role="img"
      >
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => (
          <span className={styles.slot} key={index} />
        ))}

        <div className={styles.tiles}>
          {tileSet.tiles.map((tile) => (
            <span
              className={classNames(
                styles.tile,
                tile.isLeaving && styles.leaving,
                tile.isMerged && styles.merged,
                tile.isNew && styles.fresh
              )}
              data-value={tile.value > 2048 ? 'big' : tile.value}
              key={tile.id}
              style={{ '--column': tile.column, '--row': tile.row } as React.CSSProperties}
            >
              {tile.value}
            </span>
          ))}
        </div>
      </div>

      <StatusLine>{t('play.numberMerge.hint', { tile: target })}</StatusLine>

      <ArrowButtons onPress={play} />
    </div>
  );
}

NumberMerge.displayName = 'NumberMerge';

export default NumberMerge;
