'use client';

import classNames from 'classnames';
import { useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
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
} from './game-2048.logic';
import styles from './game-2048.module.scss';
import { slideTiles, tilesFromBoard, withNewTile } from './game-2048.tiles';

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
};
const SWIPE_MIN_PX = 24;

function Game2048({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const [board, setBoard] = useState<Board>(newBoard);
  const [tileSet, setTileSet] = useState(() => tilesFromBoard(board, 1));
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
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
        summary: t('play.game2048.reached', { tile: highestTile(next) }),
      });
    } else if (!hasMoves(next)) {
      setFinished(true);
      onFinish({ outcome: 'lose', summary: t('play.game2048.stuck', { tile: highestTile(next) }) });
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
        cpu={{ label: t('play.game2048.target'), neutral: true, score: target }}
        middle={t('play.game2048.best', { tile: highestTile(board) })}
        you={{ label: t('common.you'), score }}
      />
      <div
        aria-label={t('play.game2048.boardLabel')}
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
      <StatusLine>{t('play.game2048.hint', { tile: target })}</StatusLine>
      <div className={styles.pad}>
        <Button icon="up" onClick={() => play('up')} size="sm" variant="secondary">
          {t('play.game2048.up')}
        </Button>
        <Button icon="back" onClick={() => play('left')} size="sm" variant="secondary">
          {t('play.game2048.left')}
        </Button>
        <Button icon="down" onClick={() => play('down')} size="sm" variant="secondary">
          {t('play.game2048.down')}
        </Button>
        <Button icon="next" onClick={() => play('right')} size="sm" variant="secondary">
          {t('play.game2048.right')}
        </Button>
      </div>
    </div>
  );
}

Game2048.displayName = 'Game2048';

export default Game2048;
