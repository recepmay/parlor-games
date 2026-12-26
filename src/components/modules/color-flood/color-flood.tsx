'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';
import type { TranslationKey } from '@/types/i18n';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  COLOR_SYMBOLS,
  createLevel,
  flood,
  floodedCells,
  type Grid,
  isFlooded,
  SETUPS,
} from './color-flood.logic';
import styles from './color-flood.module.scss';

const FINISH_DELAY_MS = 600;

const COLOR_NAME_KEYS: TranslationKey[] = [
  'play.colorFlood.blue',
  'play.colorFlood.green',
  'play.colorFlood.yellow',
  'play.colorFlood.orange',
  'play.colorFlood.purple',
  'play.colorFlood.pink',
];

const COLOR_CLASS_NAMES = ['blue', 'green', 'yellow', 'orange', 'purple', 'pink'] as const;

function ColorFlood({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const { colors, size } = SETUPS[difficulty];

  const start = useRunStart(progress, () => {
    const level = createLevel(difficulty);

    return { grid: level.grid, level, moves: 0 };
  });

  const { level } = start;
  const [grid, setGrid] = useState<Grid>(start.grid);
  const [moves, setMoves] = useState(start.moves);
  const won = isFlooded(grid);
  const lost = !won && moves >= level.moveLimit;
  const finished = won || lost;
  useKeepRun(progress, moves > start.moves && !finished ? { grid, level, moves } : null);
  const flooded = floodedCells(grid).size;

  useEffect(() => {
    if (!finished) return;

    return later(
      () =>
        onFinish(
          won
            ? {
                outcome: 'win',
                summary: t('play.colorFlood.winSummary', { limit: level.moveLimit, moves }),
              }
            : {
                outcome: 'lose',
                summary: t('play.colorFlood.loseSummary', { flooded, total: grid.length }),
              }
        ),
      FINISH_DELAY_MS
    );
  }, [finished, won, moves, flooded, grid.length, level.moveLimit, onFinish, later, t]);

  const pickColor = (color: number) => {
    if (finished || color === grid[0] || color >= colors) return;
    setGrid((current) => flood(current, color));
    setMoves((current) => current + 1);
  };

  useWindowKey('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const color = Number(event.key) - 1;
    if (Number.isInteger(color) && color >= 0) pickColor(color);
  });

  const movesLeft = level.moveLimit - moves;

  const status = won
    ? { text: t('play.colorFlood.won', { moves }), tone: 'you' as const }
    : lost
      ? { text: t('play.colorFlood.lost'), tone: 'danger' as const }
      : {
          text: t('play.colorFlood.prompt', { left: movesLeft }),
          tone: movesLeft <= 3 ? ('danger' as const) : ('neutral' as const),
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.colorFlood.filled'),
          neutral: true,
          score: `${Math.round((flooded / grid.length) * 100)}%`,
        }}
        you={{ label: t('play.colorFlood.movesLeft'), score: Math.max(0, movesLeft) }}
      />

      <div
        aria-label={t('play.colorFlood.boardLabel', { flooded, total: grid.length })}
        className={styles.board}
        role="img"
        style={{ '--size': size } as React.CSSProperties}
      >
        {grid.map((color, cell) => (
          <span
            aria-hidden="true"
            className={classNames(styles.cell, styles[COLOR_CLASS_NAMES[color] as string])}
            key={cell}
          >
            {COLOR_SYMBOLS[color]}
          </span>
        ))}
      </div>

      <div aria-label={t('play.colorFlood.pickerLabel')} className={styles.picker} role="group">
        {Array.from({ length: colors }, (_, color) => (
          <button
            aria-keyshortcuts={String(color + 1)}
            aria-label={t('play.colorFlood.pick', {
              color: t(COLOR_NAME_KEYS[color] as TranslationKey),
              key: color + 1,
            })}
            className={classNames(styles.swatch, styles[COLOR_CLASS_NAMES[color] as string])}
            disabled={finished || color === grid[0]}
            key={color}
            onClick={() => pickColor(color)}
            type="button"
          >
            <span aria-hidden="true">{COLOR_SYMBOLS[color]}</span>
          </button>
        ))}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

ColorFlood.displayName = 'ColorFlood';

export default ColorFlood;
